import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { UserResponse } from '../../models/auth.models';
import { API_BASE_URL, AuthService } from '../../services/auth.service';
import { ProfilPage } from './profil';

const URL = `${API_BASE_URL}/users/me`;
const INSCRIT: UserResponse = {
  id: 1, nom: 'Ben Ali', prenom: 'Sami', email: 'sami@calma.tn', profil: 'ETUDIANT', role: 'INSCRIT',
  dateCreation: '2026-01-10T10:00:00',
};

describe('ProfilPage (extension 10)', () => {
  let el: HTMLElement;
  let http: HttpTestingController;
  let detect: () => void;
  let applyProfilUpdate: ReturnType<typeof vi.spyOn>;

  async function create(user: UserResponse): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [ProfilPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    applyProfilUpdate = vi.spyOn(TestBed.inject(AuthService), 'applyProfilUpdate').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(ProfilPage);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    detect = () => fixture.detectChanges();
    detect();
    http.expectOne(URL).flush(user);
    detect();
  }

  const input = (id: string) => el.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`)!;
  const set = (id: string, v: string) => {
    const field = input(id);
    field.value = v;
    field.dispatchEvent(new Event(field instanceof HTMLSelectElement ? 'change' : 'input'));
    detect();
  };
  const click = (testId: string) => {
    el.querySelector<HTMLButtonElement>(`[data-testid="${testId}"]`)!.click();
    detect();
  };

  afterEach(() => http.verify());

  it('formulaire pré-rempli avec les données actuelles ; rôle affiché, bouton désactivé tant que rien ne change', async () => {
    await create(INSCRIT);
    expect(input('nom').value).toBe('Ben Ali');
    expect(input('prenom').value).toBe('Sami');
    expect(input('email').value).toBe('sami@calma.tn');
    expect(input('profil').value).toBe('ETUDIANT');
    expect(el.querySelector('[data-testid="role"]')?.textContent).toContain('Inscrit');
    expect(el.querySelector<HTMLButtonElement>('[data-testid="info-submit"]')!.disabled).toBe(true);
  });

  it('enregistrement : PUT des informations, message de confirmation, session mise à jour', async () => {
    await create(INSCRIT);
    set('nom', 'Trabelsi');
    set('profil', 'DEVELOPPEUR');
    click('info-submit');

    const req = http.expectOne(URL);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ nom: 'Trabelsi', prenom: 'Sami', email: 'sami@calma.tn', profil: 'DEVELOPPEUR' });
    const updated = { ...INSCRIT, nom: 'Trabelsi', profil: 'DEVELOPPEUR' as const };
    req.flush({ message: 'Vos informations ont été mises à jour.', user: updated, session: null });
    detect();

    expect(el.querySelector('[data-testid="info-success"]')?.textContent).toContain('mises à jour');
    expect(applyProfilUpdate).toHaveBeenCalledWith(updated, null);
  });

  it('validation client : champs obligatoires et email invalide, aucune requête', async () => {
    await create(INSCRIT);
    set('nom', '');
    set('email', 'pas-un-email');
    click('info-submit');
    expect(el.querySelector('[data-testid="nom-error"]')?.textContent).toContain('obligatoire');
    expect(el.querySelector('[data-testid="email-error"]')?.textContent).toContain('pas valide');
    http.expectNone(URL);
  });

  it('409 : email déjà pris affiché sous le champ et dans un message', async () => {
    await create(INSCRIT);
    set('email', 'autre@calma.tn');
    click('info-submit');
    http.expectOne(URL).flush(
      { status: 409, message: 'Un compte existe déjà avec l\'email autre@calma.tn', fieldErrors: [{ field: 'email', message: 'Cet email est déjà utilisé' }] },
      { status: 409, statusText: 'Conflict' },
    );
    detect();
    expect(el.querySelector('[data-testid="email-error"]')?.textContent).toContain('déjà utilisé');
    expect(el.querySelector('[data-testid="info-error"]')?.textContent).toContain('déjà utilisé');
  });

  it('agent : pas de champ profil, profil envoyé à null', async () => {
    await create({ ...INSCRIT, role: 'AGENT_SUIVI', profil: null as never });
    expect(el.querySelector('#profil')).toBeNull();
    set('prenom', 'Karim');
    click('info-submit');
    const req = http.expectOne(URL);
    expect(req.request.body.profil).toBeNull();
    req.flush({ message: 'ok', user: { ...INSCRIT, role: 'AGENT_SUIVI', prenom: 'Karim' }, session: null });
  });

  it('mot de passe : confirmation différente bloquée ; sinon PATCH puis confirmation', async () => {
    await create(INSCRIT);
    set('ancienMotDePasse', 'motdepasse123');
    set('nouveauMotDePasse', 'nouveau-mdp-1');
    set('confirmation', 'autre-chose');
    click('password-submit');
    expect(el.querySelector('[data-testid="confirmation-mismatch"]')).not.toBeNull();
    http.expectNone(`${URL}/password`);

    set('confirmation', 'nouveau-mdp-1');
    click('password-submit');
    const req = http.expectOne(`${URL}/password`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ ancienMotDePasse: 'motdepasse123', nouveauMotDePasse: 'nouveau-mdp-1' });
    req.flush(null, { status: 204, statusText: 'No Content' });
    detect();
    expect(el.querySelector('[data-testid="password-success"]')?.textContent).toContain('modifié');
  });

  it('mot de passe actuel incorrect (400) : erreur affichée sous le champ', async () => {
    await create(INSCRIT);
    set('ancienMotDePasse', 'faux');
    set('nouveauMotDePasse', 'nouveau-mdp-1');
    set('confirmation', 'nouveau-mdp-1');
    click('password-submit');
    http.expectOne(`${URL}/password`).flush(
      { status: 400, message: 'Des champs sont invalides', fieldErrors: [{ field: 'ancienMotDePasse', message: 'Le mot de passe actuel est incorrect' }] },
      { status: 400, statusText: 'Bad Request' },
    );
    detect();
    expect(el.querySelector('[data-testid="ancienMotDePasse-error"]')?.textContent).toContain('incorrect');
  });
});
