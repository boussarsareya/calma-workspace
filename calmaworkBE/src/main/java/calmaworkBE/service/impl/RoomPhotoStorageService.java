package calmaworkBE.service.impl;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

@Service
public class RoomPhotoStorageService {

    private static final Logger log = LoggerFactory.getLogger(RoomPhotoStorageService.class);
    private final Path directory;

    public RoomPhotoStorageService(
            @Value("${calma.storage.room-photos.directory:./uploads/room-photos}") String directory) {
        this.directory = Path.of(directory).toAbsolutePath().normalize();
    }

    public StoredFile store(byte[] content, String extension) {
        String key = UUID.randomUUID() + "." + extension;
        Path target = resolve(key);
        try {
            Files.createDirectories(directory);
            Files.write(target, content, StandardOpenOption.CREATE_NEW, StandardOpenOption.WRITE);
            return new StoredFile(key, target, content.length);
        } catch (IOException ex) {
            throw new UncheckedIOException("Impossible d'enregistrer la photo de salle", ex);
        }
    }

    public StoredFileContent get(String key) {
        Path path = resolve(key);
        if (!Files.isRegularFile(path)) {
            return null;
        }
        try {
            return new StoredFileContent(new FileSystemResource(path), Files.size(path));
        } catch (IOException ex) {
            throw new UncheckedIOException("Impossible de lire la photo de salle", ex);
        }
    }

    public void scheduleChanges(Collection<String> createdKeys, Collection<String> removedKeys) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            throw new IllegalStateException("Le stockage des photos doit être modifié dans une transaction");
        }
        List<String> created = List.copyOf(createdKeys);
        List<String> removed = List.copyOf(removedKeys);
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                deleteFiles(removed);
            }

            @Override
            public void afterCompletion(int status) {
                if (status != STATUS_COMMITTED) {
                    try {
                        deleteFiles(created);
                    } catch (UncheckedIOException ex) {
                        log.error("Impossible de supprimer les nouvelles photos après l'annulation de la transaction", ex);
                    }
                }
            }
        });
    }

    private void deleteFiles(Collection<String> keys) {
        IOException failure = null;
        for (String key : keys) {
            try {
                Files.deleteIfExists(resolve(key));
            } catch (IOException ex) {
                if (failure == null) {
                    failure = ex;
                } else {
                    failure.addSuppressed(ex);
                }
            }
        }
        if (failure != null) {
            throw new UncheckedIOException("Impossible de supprimer une ou plusieurs photos de salle", failure);
        }
    }

    private Path resolve(String key) {
        Path path = directory.resolve(key).normalize();
        if (!path.getParent().equals(directory)) {
            throw new IllegalArgumentException("Chemin de photo invalide");
        }
        return path;
    }

    public record StoredFile(String key, Path path, long size) {
    }

    public record StoredFileContent(Resource resource, long size) {
    }
}
