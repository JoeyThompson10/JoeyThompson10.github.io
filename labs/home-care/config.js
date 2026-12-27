/* Public settings: safe to ship to the browser. The sign-in pool is Car care's, so one account works in both apps. Homes are
   kept in Home care's own storage, away from the cars. */
export const SIGN_IN = 'https://thompsonswe-carcare.auth.us-east-1.amazoncognito.com';
export const CLIENT = 'heq6jnbl7n4necf28bah8ag5r';
export const API = 'https://mbo01aowsi.execute-api.us-east-1.amazonaws.com';
export const FEEDBACK = false; // true once the API has its Jira key
export const HOME = `${location.origin}/labs/home-care/`;
