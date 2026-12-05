package calmaworkBE.service.impl;

import calmaworkBE.dao.RoomPhotoRepository;
import calmaworkBE.dao.SalleRepository;
import calmaworkBE.dto.SallePhotoCollectionRequest;
import calmaworkBE.dto.SallePhotoItemRequest;
import calmaworkBE.dto.SalleResponse;
import calmaworkBE.entities.Salle;
import calmaworkBE.entities.SallePhoto;
import calmaworkBE.exception.BusinessValidationException;
import calmaworkBE.exception.ResourceNotFoundException;
import calmaworkBE.mapper.SalleMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class RoomPhotoService {

    public static final int MAX_PHOTOS = 10;
    public static final long MAX_FILE_SIZE = 5 * 1024 * 1024;
    private static final String SALLE_INTROUVABLE = "Salle introuvable";
    private static final Set<String> ALLOWED_MIME_TYPES = Set.of("image/jpeg", "image/png", "image/webp");

    private final RoomPhotoRepository photoRepository;
    private final SalleRepository salleRepository;
    private final SalleMapper salleMapper;
    private final RoomPhotoStorageService storage;

    @Transactional
    public SalleResponse replacePhotos(Long salleId, SallePhotoCollectionRequest request, List<MultipartFile> files) {
        Salle salle = salleRepository.findByIdForUpdate(salleId)
                .orElseThrow(() -> new ResourceNotFoundException(SALLE_INTROUVABLE));
        List<SallePhoto> existing = photoRepository.findBySalleIdOrderByOrdreAffichageAscIdAsc(salleId);
        List<SallePhotoItemRequest> items = request == null || request.photos() == null
                ? List.of() : request.photos();
        List<MultipartFile> uploads = files == null ? List.of() : files;

        validateSelection(items, uploads, existing);
        Map<Integer, PendingImage> pendingUploads = validateUploads(items, uploads, existing);

        List<SallePhoto> retained = new ArrayList<>();
        List<String> removedKeys = new ArrayList<>();
        Set<Long> retainedIds = new HashSet<>();

        for (int position = 0; position < items.size(); position++) {
            SallePhotoItemRequest item = items.get(position);
            if (item.photoId() != null) {
                SallePhoto photo = existing.stream()
                        .filter(candidate -> candidate.getId().equals(item.photoId()))
                        .findFirst()
                        .orElseThrow(() -> invalid("Une photo sélectionnée n'appartient pas à cette salle"));
                photo.setOrdreAffichage(position);
                photo.setPrincipale(item.principale());
                retained.add(photo);
                retainedIds.add(photo.getId());
            } else {
                PendingImage image = pendingUploads.get(item.uploadIndex());
                RoomPhotoStorageService.StoredFile stored = storage.store(image.content(), image.extension());
                storage.scheduleChanges(List.of(stored.key()), List.of());
                retained.add(SallePhoto.builder()
                        .salle(salle)
                        .cheminStockage(stored.key())
                        .nomFichier(image.fileName())
                        .typeMime(image.mimeType())
                        .tailleOctets(stored.size())
                        .empreinteSha256(image.sha256())
                        .principale(item.principale())
                        .ordreAffichage(position)
                        .build());
            }
        }

        for (SallePhoto photo : existing) {
            if (!retainedIds.contains(photo.getId())) {
                removedKeys.add(photo.getCheminStockage());
                photoRepository.delete(photo);
            }
        }
        photoRepository.saveAllAndFlush(retained);
        storage.scheduleChanges(List.of(), removedKeys);
        return salleMapper.toResponse(salle, retained);
    }

    @Transactional(readOnly = true)
    public StoredPhotoContent getPhoto(Long salleId, Long photoId) {
        SallePhoto photo = photoRepository.findBySalleIdAndId(salleId, photoId)
                .orElseThrow(() -> new ResourceNotFoundException("Photo introuvable"));
        RoomPhotoStorageService.StoredFileContent file = storage.get(photo.getCheminStockage());
        if (file == null) {
            throw new ResourceNotFoundException("Fichier photo introuvable");
        }
        return new StoredPhotoContent(file.resource(), file.size(), photo.getTypeMime(), photo.getNomFichier());
    }

    public void scheduleSallePhotoCleanup(Salle salle) {
        List<String> keys = photoRepository.findBySalleIdOrderByOrdreAffichageAscIdAsc(salle.getId()).stream()
                .map(SallePhoto::getCheminStockage)
                .toList();
        storage.scheduleChanges(List.of(), keys);
    }

    private Map<Integer, PendingImage> validateUploads(List<SallePhotoItemRequest> items, List<MultipartFile> uploads,
                                                       List<SallePhoto> existing) {
        Map<Integer, PendingImage> pending = new HashMap<>();
        Set<String> hashes = new HashSet<>();
        Set<Long> retainedIds = items.stream().map(SallePhotoItemRequest::photoId)
                .filter(id -> id != null).collect(java.util.stream.Collectors.toSet());
        existing.stream()
                .filter(photo -> retainedIds.contains(photo.getId()))
                .map(SallePhoto::getEmpreinteSha256)
                .forEach(hashes::add);

        for (SallePhotoItemRequest item : items) {
            if (item.uploadIndex() == null) {
                continue;
            }
            MultipartFile file = uploads.get(item.uploadIndex());
            PendingImage image = inspect(file);
            if (!hashes.add(image.sha256())) {
                throw invalid("La même image ne peut pas être ajoutée plusieurs fois à une salle");
            }
            pending.put(item.uploadIndex(), image);
        }
        return pending;
    }

    private void validateSelection(List<SallePhotoItemRequest> items, List<MultipartFile> uploads,
                                  List<SallePhoto> existing) {
        if (items.size() > MAX_PHOTOS) {
            throw invalid("Une salle peut contenir au maximum " + MAX_PHOTOS + " photos");
        }
        long principalCount = items.stream().filter(SallePhotoItemRequest::principale).count();
        if ((items.isEmpty() && principalCount != 0) || (!items.isEmpty() && principalCount != 1)) {
            throw invalid("La galerie doit contenir exactement une photo principale");
        }

        Set<Long> existingIds = existing.stream().map(SallePhoto::getId).collect(java.util.stream.Collectors.toSet());
        Set<Long> selectedIds = new HashSet<>();
        Set<Integer> selectedUploads = new HashSet<>();
        for (SallePhotoItemRequest item : items) {
            boolean hasPhotoId = item.photoId() != null;
            boolean hasUploadIndex = item.uploadIndex() != null;
            if (hasPhotoId == hasUploadIndex) {
                throw invalid("Chaque photo doit être une photo existante ou un fichier importé");
            }
            if (hasPhotoId) {
                if (!existingIds.contains(item.photoId()) || !selectedIds.add(item.photoId())) {
                    throw invalid("Une photo sélectionnée n'appartient pas à cette salle ou est répétée");
                }
            } else if (item.uploadIndex() < 0 || item.uploadIndex() >= uploads.size()
                    || !selectedUploads.add(item.uploadIndex())) {
                throw invalid("La sélection des fichiers est invalide");
            }
        }
        if (selectedUploads.size() != uploads.size()) {
            throw invalid("Tous les fichiers importés doivent être associés à la galerie");
        }
    }

    private PendingImage inspect(MultipartFile file) {
        if (file.isEmpty() || file.getSize() > MAX_FILE_SIZE) {
            throw invalid("Chaque image doit peser au maximum 5 Mo et ne pas être vide");
        }
        String originalName = sanitizeFileName(file.getOriginalFilename());
        String extension = extension(originalName);
        String declaredMime = file.getContentType() == null ? "" : file.getContentType().toLowerCase(Locale.ROOT);
        if (!ALLOWED_MIME_TYPES.contains(declaredMime)) {
            throw invalid("Formats acceptés : JPG, JPEG, PNG et WebP");
        }
        try {
            byte[] content = file.getBytes();
            String detectedMime = detectMimeType(content);
            if (!declaredMime.equals(detectedMime) || !extensionMatches(extension, detectedMime)) {
                throw invalid("Le type réel du fichier ne correspond pas à son format déclaré");
            }
            return new PendingImage(content, detectedMime, extension, originalName, sha256(content));
        } catch (IOException ex) {
            throw new UncheckedIOException("Impossible de lire le fichier image", ex);
        }
    }

    private static String detectMimeType(byte[] content) {
        if (content.length >= 3 && (content[0] & 0xff) == 0xff && (content[1] & 0xff) == 0xd8
                && (content[2] & 0xff) == 0xff) {
            return "image/jpeg";
        }
        byte[] pngSignature = {(byte) 0x89, 'P', 'N', 'G', 13, 10, 26, 10};
        if (content.length >= pngSignature.length
                && Arrays.equals(Arrays.copyOf(content, pngSignature.length), pngSignature)) {
            return "image/png";
        }
        if (content.length >= 12 && new String(content, 0, 4, java.nio.charset.StandardCharsets.US_ASCII).equals("RIFF")
                && new String(content, 8, 4, java.nio.charset.StandardCharsets.US_ASCII).equals("WEBP")) {
            return "image/webp";
        }
        throw invalid("Le fichier n'est pas une image JPG, PNG ou WebP valide");
    }

    private static boolean extensionMatches(String extension, String mimeType) {
        return switch (mimeType) {
            case "image/jpeg" -> extension.equals("jpg") || extension.equals("jpeg");
            case "image/png" -> extension.equals("png");
            case "image/webp" -> extension.equals("webp");
            default -> false;
        };
    }

    private static String extension(String fileName) {
        int dot = fileName.lastIndexOf('.');
        if (dot < 0 || dot == fileName.length() - 1) {
            throw invalid("Le fichier doit avoir une extension JPG, JPEG, PNG ou WebP");
        }
        String extension = fileName.substring(dot + 1).toLowerCase(Locale.ROOT);
        if (!Set.of("jpg", "jpeg", "png", "webp").contains(extension)) {
            throw invalid("Formats acceptés : JPG, JPEG, PNG et WebP");
        }
        return extension;
    }

    private static String sanitizeFileName(String fileName) {
        if (fileName == null || fileName.isBlank()) {
            throw invalid("Le nom du fichier est obligatoire");
        }
        String normalized = fileName.replace('\\', '/');
        String clean = normalized.substring(normalized.lastIndexOf('/') + 1)
                .replaceAll("[\\p{Cntrl}]", "")
                .trim();
        if (clean.isBlank() || clean.length() > 255) {
            throw invalid("Le nom du fichier est invalide");
        }
        return clean;
    }

    private static String sha256(byte[] content) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(content));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 n'est pas disponible", ex);
        }
    }

    private static BusinessValidationException invalid(String message) {
        return new BusinessValidationException("photos", message);
    }

    public record StoredPhotoContent(Resource resource, long size, String mimeType, String fileName) {
    }

    private record PendingImage(byte[] content, String mimeType, String extension, String fileName, String sha256) {
    }
}
