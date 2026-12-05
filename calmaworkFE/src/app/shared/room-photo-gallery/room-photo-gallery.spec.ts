import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SallePhoto } from '../../models/salle.models';
import { RoomPhotoGallery } from './room-photo-gallery';

describe('RoomPhotoGallery', () => {
  let fixture: ComponentFixture<RoomPhotoGallery>;
  let element: HTMLElement;

  const photos: SallePhoto[] = [
    { id: 1, salleId: 7, url: '/api/salles/7/photos/1/content', nomFichier: 'salle-avant.jpg',
      typeMime: 'image/jpeg', tailleOctets: 1024, principale: false, ordreAffichage: 0, dateAjout: '' },
    { id: 2, salleId: 7, url: '/api/salles/7/photos/2/content', nomFichier: 'salle-principale.webp',
      typeMime: 'image/webp', tailleOctets: 2048, principale: true, ordreAffichage: 1, dateAjout: '' },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [RoomPhotoGallery] }).compileComponents();
    fixture = TestBed.createComponent(RoomPhotoGallery);
    element = fixture.nativeElement;
    fixture.componentRef.setInput('roomName', 'Salle Atlas');
    fixture.componentRef.setInput('photos', photos);
    fixture.detectChanges();
  });

  it('affiche la photo principale avant les autres photos', () => {
    expect(element.querySelector('figcaption')?.textContent).toContain('salle-principale.webp');
    expect(element.querySelector('.gallery__primary')?.textContent).toContain('Photo principale');
  });

  it('permet de sélectionner une autre miniature', () => {
    element.querySelectorAll<HTMLButtonElement>('.gallery__thumbnail')[0].click();
    fixture.detectChanges();

    expect(element.querySelector('figcaption')?.textContent).toContain('salle-avant.jpg');
    expect(element.querySelector('.gallery__primary')).toBeNull();
  });
});
