// App-wide settings that are not the organiser's to change.

/**
 * WhatsApp number for Send Feedback and Report a Problem, in international form without "+"
 * (for example 2348012345678). Empty: Ajo opens the share sheet instead, so the organiser picks where to send it.
 */
export const SUPPORT_WHATSAPP = '';

/**
 * Google Drive backups on Android: the OAuth "Web application" client ID from Google Cloud
 * (APIs & Services › Credentials), ending in .apps.googleusercontent.com. The same project needs an
 * "Android" client for the app's package name and signing SHA-1, and the Google Drive API turned on.
 * Empty: the Backup screen says Google Drive isn't set up yet.
 */
export const GOOGLE_WEB_CLIENT_ID = '';
