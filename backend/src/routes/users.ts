import { Router, Request, Response } from 'express'
import { Prisma } from '@prisma/client'
import { authenticateToken } from '../middleware/auth'
import { prisma } from '../lib/prisma'
import { hashPassword } from '../utils/passwordHash'
import { ModulePermissionService } from '../services/modulePermissionService'

const router = Router()

interface AuthRequest extends Request {
  user?: { id: string; email: string; role: string }
}

type AllowedRole = 'admin' | 'user'

const ALLOWED_ROLES: AllowedRole[] = ['admin', 'user']

// Select apenas colunas que existem no banco (evita erro se slack_user_id/slack_notify não existirem)
const userSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  department: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true
} as const

const serializeUser = (user: any) => ({
  id: user.id,
  email: user.email,
  name: user.name,
  role: user.role as AllowedRole,
  department: user.department ?? undefined,
  isActive: user.isActive,
  lastLoginAt: user.lastLoginAt instanceof Date ? user.lastLoginAt.toISOString() : user.lastLoginAt ?? null,
  createdAt: user.createdAt instanceof Date ? user.createdAt.toISOString() : user.createdAt,
  updatedAt: user.updatedAt instanceof Date ? user.updatedAt.toISOString() : user.updatedAt
})

// GET /api/users - Listar todos os usuários
router.get('/', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.user?.role !== 'admin') {
      res.status(403).json({
        success: false,
        message: 'Sem permissão para listar usuários'
      })
      return
    }

    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: userSelect
    })

    res.json({
      success: true,
      data: users.map(serializeUser)
    })
  } catch (error) {
    console.error('Erro ao listar usuários:', error)
    res.status(500).json({
      success: false,
      message: 'Erro ao listar usuários'
    })
  }
})

// GET /api/users/:id - Buscar usuário por ID
router.get('/:id', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params as { id: string }

    if (req.user?.role !== 'admin' && req.user?.id !== id) {
      res.status(403).json({
        success: false,
        message: 'Sem permissão para visualizar este usuário'
      })
      return
    }

    const user = await prisma.user.findUnique({
      where: { id },
      select: userSelect
    })

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      })
      return
    }

    res.json({
      success: true,
      data: serializeUser(user)
    })
  } catch (error) {
    console.error('Erro ao buscar usuário:', error)
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar usuário'
    })
  }
})

// POST /api/users - Criar novo usuário
router.post('/', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.user?.role !== 'admin') {
      res.status(403).json({
        success: false,
        message: 'Sem permissão para criar usuários'
      })
      return
    }

    const { email, name, password, role, department } = req.body

    // Tornar senha opcional para usuários que ainda não autenticaram pelo Google
    if (!email || !name) {
      res.status(400).json({
        success: false,
        message: 'Email e nome são obrigatórios'
      })
      return
    }

    if (role && !ALLOWED_ROLES.includes(role)) {
      res.status(400).json({
        success: false,
        message: 'Função inválida'
      })
      return
    }

    const emailExists = await prisma.user.findUnique({
      where: { email },
      select: { id: true }
    })

    if (emailExists) {
      res.status(409).json({
        success: false,
        message: 'Email já cadastrado'
      })
      return
    }

    // Se não tiver senha, criar usuário pendente de autenticação Google
    const passwordHash = password 
      ? await hashPassword(password)
      : 'pending-google-auth' // Marcador especial para usuários pendentes

    const newUser = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash,
        role: role && ALLOWED_ROLES.includes(role) ? role : 'user',
        department: department || null,
        isActive: true
      },
      select: userSelect
    })

    // Criar permissões padrão dos módulos (JAPPAY e JAPFINANCE) para o novo usuário
    try {
      await ModulePermissionService.createDefaultModulePermissions(newUser.id)
    } catch (error) {
      console.error('Erro ao criar permissões padrão dos módulos:', error)
      // Não falhar a criação do usuário se houver erro na permissão
    }

    res.status(201).json({
      success: true,
      message: password 
        ? 'Usuário criado com sucesso' 
        : 'Usuário criado. Aguardando autenticação Google.',
      data: serializeUser(newUser)
    })
  } catch (error) {
    console.error('Erro ao criar usuário:', error)
    res.status(500).json({
      success: false,
      message: 'Erro ao criar usuário'
    })
  }
})

const PROFILE_SELECT = {
  id: true, name: true, email: true, role: true, department: true,
  apelido: true, bio: true, phone: true, picture: true, statusMessage: true,
  coverImage: true, profileColor: true, linkedinUrl: true,
} as const;

// PATCH /api/users/me - Atualizar próprio perfil
router.patch('/me', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { name, apelido, bio, phone, statusMessage, coverImage, profileColor, linkedinUrl } = req.body as {
      name?: string; apelido?: string; bio?: string; phone?: string; statusMessage?: string;
      coverImage?: string; profileColor?: string; linkedinUrl?: string;
    };

    const data: Record<string, unknown> = {};
    if (name !== undefined) data['name'] = name.trim();
    if (apelido !== undefined) data['apelido'] = apelido.trim() || null;
    if (bio !== undefined) data['bio'] = bio.trim() || null;
    if (phone !== undefined) data['phone'] = phone.trim() || null;
    if (statusMessage !== undefined) data['statusMessage'] = statusMessage.trim() || null;
    if (coverImage !== undefined) data['coverImage'] = coverImage || null;
    if (profileColor !== undefined) data['profileColor'] = profileColor || null;
    if (linkedinUrl !== undefined) data['linkedinUrl'] = linkedinUrl?.trim() || null;

    if (Object.keys(data).length === 0) {
      res.status(400).json({ success: false, message: 'Nenhum campo para atualizar.' });
      return;
    }

    const updated = await prisma.user.update({ where: { id: userId }, select: PROFILE_SELECT, data });
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
})

// GET /api/users/:id/profile - Perfil público de um usuário
router.get('/:id/profile', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params as { id: string }
    const user = await prisma.user.findUnique({ where: { id }, select: PROFILE_SELECT })
    if (!user) {
      res.status(404).json({ success: false, message: 'Usuário não encontrado' })
      return
    }
    res.json({ success: true, data: user })
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// PUT /api/users/:id - Atualizar usuário
router.put('/:id', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params as { id: string }

    if (req.user?.role !== 'admin') {
      res.status(403).json({
        success: false,
        message: 'Sem permissão para atualizar usuários'
      })
      return
    }

    const { name, email, role, department, isActive, newPassword } = req.body

    const existingUser = await prisma.user.findUnique({
      where: { id },
      select: { id: true }
    })

    if (!existingUser) {
      res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      })
      return
    }

    if (email !== undefined) {
      if (!email) {
        res.status(400).json({
          success: false,
          message: 'Email inválido'
        })
        return
      }

      const emailExists = await prisma.user.findFirst({
        where: {
          email,
          NOT: { id }
        },
        select: { id: true }
      })

      if (emailExists) {
        res.status(409).json({
          success: false,
          message: 'Email já cadastrado'
        })
        return
      }
    }

    if (role && !ALLOWED_ROLES.includes(role)) {
      res.status(400).json({
        success: false,
        message: 'Função inválida'
      })
      return
    }

    if (newPassword && newPassword.length < 6) {
      res.status(400).json({
        success: false,
        message: 'Nova senha deve ter pelo menos 6 caracteres'
      })
      return
    }

    const updateData: any = {}

    if (name !== undefined) updateData.name = name
    if (email !== undefined) updateData.email = email
    if (role !== undefined) updateData.role = role
    if (department !== undefined) updateData.department = department || null
    if (typeof isActive === 'boolean') updateData.isActive = isActive
    if (newPassword) {
      updateData.passwordHash = await hashPassword(newPassword)
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: updateData,
      select: userSelect
    })

    res.json({
      success: true,
      message: 'Usuário atualizado com sucesso',
      data: serializeUser(updatedUser)
    })
  } catch (error) {
    console.error('Erro ao atualizar usuário:', error)
    res.status(500).json({
      success: false,
      message: 'Erro ao atualizar usuário'
    })
  }
})

// DELETE /api/users/:id - Deletar usuário
router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params as { id: string }

    if (req.user?.role !== 'admin') {
      res.status(403).json({
        success: false,
        message: 'Sem permissão para deletar usuários'
      })
      return
    }

    if (req.user?.id === id) {
      res.status(400).json({
        success: false,
        message: 'Não é possível deletar o próprio usuário'
      })
      return
    }

    await prisma.user.delete({
      where: { id }
    })

    res.json({
      success: true,
      message: 'Usuário deletado com sucesso'
    })
  } catch (error) {
    console.error('Erro ao deletar usuário:', error)

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
      res.status(409).json({
        success: false,
        message: 'Não é possível deletar o usuário porque existem registros relacionados'
      })
      return
    }

    res.status(500).json({
      success: false,
      message: 'Erro ao deletar usuário'
    })
  }
})

export { router as usersRoutes }
