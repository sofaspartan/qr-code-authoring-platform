import type { Handler } from '@netlify/functions'
import { createFolder, deleteFolder, listFolders, updateFolder } from './_shared/folders'
import { requireAuth } from './_shared/auth'
import {
  badRequest,
  created,
  noContent,
  notFound,
  ok,
  optionsResponse,
  serverError,
} from './_shared/response'
import { attachBlobsContext } from './_shared/storage'
import { folderWriteSchema, parseBody } from './_shared/validation'

export const handler: Handler = async (event) => {
  attachBlobsContext(event)
  if (event.httpMethod === 'OPTIONS') return optionsResponse()

  const auth = await requireAuth(event)
  if ('error' in auth) return auth.error

  const id = event.queryStringParameters?.id

  try {
    if (event.httpMethod === 'GET') {
      const items = await listFolders(auth.userId)
      return ok({ items })
    }

    if (event.httpMethod === 'POST') {
      const parsed = parseBody(event.body, folderWriteSchema)
      if ('error' in parsed) return badRequest(parsed.error, parsed.details)
      const folder = await createFolder({ userId: auth.userId, ...parsed.data })
      return created({ folder })
    }

    if (event.httpMethod === 'PATCH') {
      if (!id) return badRequest('Folder id is required')
      const parsed = parseBody(event.body, folderWriteSchema.partial())
      if ('error' in parsed) return badRequest(parsed.error, parsed.details)
      const folder = await updateFolder(auth.userId, id, parsed.data)
      return ok({ folder })
    }

    if (event.httpMethod === 'DELETE') {
      if (!id) return badRequest('Folder id is required')
      await deleteFolder(auth.userId, id)
      return noContent()
    }

    return badRequest('Method not allowed')
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') return notFound('Folder not found')
    console.error('folders', err)
    return serverError('Could not update folders')
  }
}
