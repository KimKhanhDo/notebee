export interface SignedInPerson {
  id: string;
  name: string;
  firstName: string;
  email: string;
}

export interface SignInRequest {
  code: string;
}
