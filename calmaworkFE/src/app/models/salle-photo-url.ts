import { API_BASE_URL } from '../services/auth.service';

const API_ORIGIN = new URL(API_BASE_URL).origin;

export function sallePhotoUrl(url: string): string {
  return /^https?:\/\//i.test(url) ? url : new URL(url, API_ORIGIN).toString();
}
