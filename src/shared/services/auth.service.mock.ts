export const INITIAL_PASSWORD = "123456789";

export interface MockUser {
  id: string;
  email: string;
  password: string;
  displayName: string;
  firstName: string;
  lastName: string;
  nickname: string;
  mustChangePassword: boolean;
  needsProfile: boolean;
}

export const MOCK_USERS: MockUser[] = [
  {
    id: "u-demo",
    email: "demo@hongta.local",
    password: "hongta123",
    displayName: "Demo User",
    firstName: "Demo",
    lastName: "Hongta",
    nickname: "Demo",
    mustChangePassword: false,
    needsProfile: false,
  },
  {
    id: "u-new",
    email: "new@hongta.local",
    password: INITIAL_PASSWORD,
    displayName: "New Staff",
    firstName: "New",
    lastName: "Staff",
    nickname: "New",
    mustChangePassword: true,
    needsProfile: false,
  },
  {
    id: "u-profile",
    email: "profile@hongta.local",
    password: "hongta123",
    displayName: "",
    firstName: "",
    lastName: "",
    nickname: "",
    mustChangePassword: false,
    needsProfile: true,
  },
];
