import type { User } from "../domain/user.ts"

export type Registration = Readonly<{
	name: string
	email: string
	password: string
}>

export type UserRegistry = {
	// Creates the User, or gives their new name and password to the one who already has this email.
	save(registration: Registration): Promise<User>
}
