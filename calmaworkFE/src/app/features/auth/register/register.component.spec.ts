import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RegisterComponent } from './register.component';

describe('RegisterComponent', () => {
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('requires all fields and one profile before sending a request', () => {
    const fixture = TestBed.createComponent(RegisterComponent);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(fixture.componentInstance['form'].invalid).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Le prénom est obligatoire');
    expect(fixture.nativeElement.textContent).toContain('Choisissez un profil');
    httpTesting.expectNone('/api/auth/register');
  });

  it('submits a valid registration and displays the confirmation', () => {
    const fixture = TestBed.createComponent(RegisterComponent);
    fixture.componentInstance['form'].setValue({
      firstName: ' Amira ', lastName: ' Ben Ali ', email: ' amira@example.com ',
      password: 'secret123', role: 'ETUDIANT',
    });
    fixture.detectChanges();
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));

    const request = httpTesting.expectOne('/api/auth/register');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      firstName: 'Amira', lastName: 'Ben Ali', email: 'amira@example.com',
      password: 'secret123', role: 'ETUDIANT',
    });
    request.flush({ message: 'Compte créé avec succès' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Compte créé avec succès');
  });

  it('shows a clear message when the email is already used', () => {
    const fixture = TestBed.createComponent(RegisterComponent);
    fixture.componentInstance['form'].setValue({
      firstName: 'Amira', lastName: 'Ben Ali', email: 'amira@example.com',
      password: 'secret123', role: 'ETUDIANT',
    });
    fixture.detectChanges();
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));

    httpTesting.expectOne('/api/auth/register').flush(
      { message: 'Cette adresse email est déjà utilisée' },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('Cette adresse email est déjà utilisée');
  });
});