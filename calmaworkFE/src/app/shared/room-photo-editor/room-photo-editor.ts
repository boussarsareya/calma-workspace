import { isPlatformBrowser } from '@angular/common';
import { Component, ElementRef, OnDestroy, OnInit, PLATFORM_ID, inject, input, output, signal, viewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { SallePhoto, SallePhotoSelection } from '../../models/salle.models';
import { sallePhotoUrl } from '../../models/salle-photo-url';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_PHOTOS = 10;
const ACCEPTED_TYPES = new Map([
  ['image/jpeg', ['jpg', 'jpeg']],
  ['image/png', ['png']],
  ['image/webp', ['webp']],
]);

interface PhotoDraft {
  key: string;
  photoId: number | null;
  file: File | null;
  name: string;
  previewUrl: string;
  principale: boolean;
}

@Component({
  selector: 'app-room-photo-editor',
  imports: [MatIconModule],
  templateUrl: './room-photo-editor.html',
  styleUrl: './room-photo-editor.scss',
})
export class RoomPhotoEditor implements OnInit, OnDestroy {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('cameraVideo');
  private readonly replaceInput = viewChild.required<ElementRef<HTMLInputElement>>('replaceInput');
  private stream: MediaStream | null = null;
  private readonly objectUrls = new Set<string>();

  readonly photos = input<SallePhoto[]>([]);
  readonly uploadProgress = input<number | null>(null);
  readonly selectionChange = output<SallePhotoSelection>();

  protected readonly drafts = signal<PhotoDraft[]>([]);
  protected readonly errors = signal<string[]>([]);
  protected readonly cameraOpen = signal(false);
  protected readonly cameraError = signal<string | null>(null);
  protected readonly replacingKey = signal<string | null>(null);
  protected readonly maxPhotos = MAX_PHOTOS;

  ngOnInit(): void {
    this.drafts.set(this.photos().map((photo) => ({
      key: `existing-${photo.id}`,
      photoId: photo.id,
      file: null,
      name: photo.nomFichier,
      previewUrl: sallePhotoUrl(photo.url),
      principale: photo.principale,
    })));
  }

  ngOnDestroy(): void {
    this.stopCamera();
    this.objectUrls.forEach((url) => URL.revokeObjectURL(url));
  }

  protected addFilesFromInput(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    this.addFiles(Array.from(inputElement.files ?? []));
    inputElement.value = '';
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.addFiles(Array.from(event.dataTransfer?.files ?? []));
  }

  protected replace(key: string): void {
    this.replacingKey.set(key);
    this.replaceInput().nativeElement.value = '';
    this.replaceInput().nativeElement.click();
  }

  protected replaceFromInput(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const file = inputElement.files?.[0];
    const key = this.replacingKey();
    inputElement.value = '';
    this.replacingKey.set(null);
    if (file && key) {
      const validated = this.validateFile(file);
      if (validated) {
        this.replaceDraft(key, file);
      }
    }
  }

  protected remove(key: string): void {
    const removed = this.drafts().find((draft) => draft.key === key);
    if (removed) {
      this.revokePreview(removed.previewUrl);
    }
    this.drafts.update((items) => {
      const remaining = items.filter((item) => item.key !== key);
      if (remaining.length && !remaining.some((item) => item.principale)) {
        remaining[0].principale = true;
      }
      return [...remaining];
    });
    this.emitSelection();
  }

  protected setPrimary(key: string): void {
    this.drafts.update((items) => items.map((item) => ({ ...item, principale: item.key === key })));
    this.emitSelection();
  }

  protected move(index: number, offset: -1 | 1): void {
    const target = index + offset;
    const items = [...this.drafts()];
    if (target < 0 || target >= items.length) {
      return;
    }
    [items[index], items[target]] = [items[target], items[index]];
    this.drafts.set(items);
    this.emitSelection();
  }

  protected async startCamera(): Promise<void> {
    this.stopCamera();
    this.cameraError.set(null);
    if (!this.isBrowser || !navigator.mediaDevices?.getUserMedia) {
      this.cameraError.set('La caméra n’est pas disponible sur cet appareil ou cette connexion.');
      return;
    }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      const video = this.video().nativeElement;
      video.srcObject = this.stream;
      await video.play();
      this.cameraOpen.set(true);
    } catch (error) {
      this.stopCamera();
      this.cameraError.set(error instanceof DOMException && error.name === 'NotAllowedError'
        ? 'L’accès à la caméra a été refusé. Autorisez-le dans les réglages de votre navigateur.'
        : 'Impossible d’ouvrir la caméra. Vérifiez qu’elle est disponible puis réessayez.');
    }
  }

  protected stopCamera(): void {
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    if (this.isBrowser) {
      this.video().nativeElement.srcObject = null;
    }
    this.cameraOpen.set(false);
  }

  protected capturePhoto(): void {
    const video = this.video().nativeElement;
    if (!video.videoWidth || !video.videoHeight) {
      this.cameraError.set('L’aperçu caméra n’est pas encore prêt. Patientez un instant puis réessayez.');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    if (!context) {
      this.cameraError.set('La capture n’a pas pu être préparée sur cet appareil.');
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) {
        this.cameraError.set('La photo n’a pas pu être créée. Réessayez.');
        return;
      }
      const file = new File([blob], `photo-salle-${Date.now()}.jpg`, { type: 'image/jpeg' });
      this.addFiles([file]);
    }, 'image/jpeg', 0.92);
  }

  private addFiles(files: File[]): void {
    this.errors.set([]);
    const additions: PhotoDraft[] = [];
    for (const file of files) {
      if (!this.validateFile(file)) {
        continue;
      }
      const duplicate = [...this.drafts(), ...additions]
        .some((draft) => draft.name.toLowerCase() === file.name.toLowerCase()
          && draft.file?.size === file.size
          && draft.file.lastModified === file.lastModified);
      if (duplicate) {
        this.errors.update((items) => [...items, `« ${file.name} » est déjà dans la galerie.`]);
        continue;
      }
      if (this.drafts().length + additions.length >= MAX_PHOTOS) {
        this.errors.update((items) => [...items, `Une salle peut contenir au maximum ${MAX_PHOTOS} photos.`]);
        break;
      }
      additions.push(this.createDraft(file));
    }
    if (!additions.length) {
      return;
    }
    this.drafts.update((items) => {
      const combined = [...items, ...additions];
      if (!combined.some((item) => item.principale)) {
        combined[0].principale = true;
      }
      return combined;
    });
    this.emitSelection();
  }

  private replaceDraft(key: string, file: File): void {
    this.errors.set([]);
    const existing = this.drafts().find((draft) => draft.key === key);
    if (!existing) {
      return;
    }
    const duplicate = this.drafts().some((draft) => draft.key !== key
      && draft.name.toLowerCase() === file.name.toLowerCase()
      && draft.file?.size === file.size
      && draft.file.lastModified === file.lastModified);
    if (duplicate) {
      this.errors.set([`« ${file.name} » est déjà dans la galerie.`]);
      return;
    }
    const replacement = this.createDraft(file, key, existing.principale);
    this.revokePreview(existing.previewUrl);
    this.drafts.update((items) => items.map((draft) => draft.key === key ? replacement : draft));
    this.emitSelection();
  }

  private validateFile(file: File): boolean {
    const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
    const allowedExtensions = ACCEPTED_TYPES.get(file.type);
    const reasons: string[] = [];
    if (!allowedExtensions?.includes(extension)) {
      reasons.push('Formats acceptés : JPG, JPEG, PNG et WebP.');
    }
    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      reasons.push('Chaque image doit peser au maximum 5 Mo et ne pas être vide.');
    }
    if (reasons.length) {
      this.errors.update((items) => [...items, `${file.name} : ${reasons.join(' ')}`]);
      return false;
    }
    return true;
  }

  private createDraft(file: File, key = `new-${crypto.randomUUID()}`, principale = false): PhotoDraft {
    const previewUrl = this.isBrowser ? URL.createObjectURL(file) : '';
    if (previewUrl) {
      this.objectUrls.add(previewUrl);
    }
    return { key, photoId: null, file, name: file.name, previewUrl, principale };
  }

  private revokePreview(url: string): void {
    if (url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
      this.objectUrls.delete(url);
    }
  }

  private emitSelection(): void {
    const items = this.drafts();
    const files = items.flatMap((item) => item.file ? [item.file] : []);
    let uploadIndex = 0;
    this.selectionChange.emit({
      files,
      photos: items.map((item) => {
        const index = item.file ? uploadIndex++ : null;
        return { photoId: item.file ? null : item.photoId, uploadIndex: index, principale: item.principale };
      }),
    });
  }
}
