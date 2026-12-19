import type { Request, Response } from 'express'
import * as userService from '../services/userService'
import type {
  CreateTeamInput,
  CreateUserInput,
  ListUsersInput,
  UpdateTeamInput,
  UpdateUserInput,
} from '../validators/user.schema'

/** GET /api/users — admin only. */
export async function listUsers(req: Request, res: Response): Promise<void> {
  const query = req.validatedQuery as ListUsersInput
  const result = await userService.listUsers(query)
  res.json({ data: result.items, meta: result.meta })
}

/** POST /api/users — admin creates staff/admin accounts. */
export async function createUser(req: Request, res: Response): Promise<void> {
  const user = await userService.createUser(
    req.body as CreateUserInput,
    req.user!.id,
  )
  res.status(201).json({ data: user })
}

/** PATCH /api/users/:id — admin only. */
export async function updateUser(req: Request, res: Response): Promise<void> {
  const { id } = req.validatedParams as { id: string }
  const user = await userService.updateUser(
    id,
    req.body as UpdateUserInput,
    req.user!.id,
  )
  res.json({ data: user })
}

/** DELETE /api/users/:id — admin deletes a staff account. */
export async function deleteUser(req: Request, res: Response): Promise<void> {
  const { id } = req.validatedParams as { id: string }
  await userService.deleteUser(id, req.user!.id)
  res.json({ data: { id } })
}

/** GET /api/teams — any authenticated user (needed by assignment pickers). */
export async function listTeams(_req: Request, res: Response): Promise<void> {
  const teams = await userService.listTeams()
  res.json({ data: teams })
}

/** POST /api/teams — admin only. */
export async function createTeam(req: Request, res: Response): Promise<void> {
  const team = await userService.createTeam(req.body as CreateTeamInput)
  res.status(201).json({ data: team })
}

/** PATCH /api/teams/:id — admin only. */
export async function updateTeam(req: Request, res: Response): Promise<void> {
  const { id } = req.validatedParams as { id: string }
  const team = await userService.updateTeam(id, req.body as UpdateTeamInput)
  res.json({ data: team })
}
