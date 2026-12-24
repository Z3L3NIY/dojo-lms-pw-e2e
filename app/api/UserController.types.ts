export type Credentials = { email: string; password: string };

export type SignUpData = Credentials & { name: string };

export type User = {
    id: string;
    name: string;
    email: string;
    role: "ADMIN" | "STUDENT";
};
