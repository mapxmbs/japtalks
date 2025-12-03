import express from 'express'
import { PrismaClient } from '@prisma/client'
import jwt from 'jsonwebtoken'
import { OAuth2Client } from 'google-auth-library'

const router = express.Router()
const prisma = new PrismaClient()

// Configuração do Google OAuth
const client = new OAuth2Client(process.env['GOOGLE_CLIENT_ID'])

// POST /api/auth/google/verify - Verificar token Google
router.post('/verify', async (req, res) => {
  try {
    const { token } = req.body

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Token não fornecido'
      })
    }

    // Verificar o token com o Google
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env['GOOGLE_CLIENT_ID'] || ''
    })

    const payload = ticket.getPayload()
    
    if (!payload) {
      return res.status(400).json({
        success: false,
        message: 'Token inválido'
      })
    }

    const { email, name, email_verified } = payload

    if (!email || !email_verified) {
      return res.status(400).json({
        success: false,
        message: 'Email não verificado'
      })
    }

    // Verificar se o domínio é permitido
    const allowedDomains = process.env['ALLOWED_DOMAINS']?.split(',') || ['japura.com.br']
    const domain = email.split('@')[1]
    
    if (!allowedDomains.includes(domain)) {
      return res.status(403).json({
        success: false,
        message: 'Domínio não autorizado'
      })
    }

    // Buscar ou criar usuário
    let user = await prisma.user.findUnique({
      where: { email }
    })

    if (!user) {
      // Criar novo usuário
      user = await prisma.user.create({
        data: {
          email,
          name: name || email.split('@')[0],
          passwordHash: 'google-oauth-user', // Senha temporária para usuários OAuth
          role: 'user', // Role padrão
          isActive: true
        }
      })
    } else {
      // Atualizar dados do usuário
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          name: name || user.name
        }
      })
    }

    // Gerar JWT
    const jwtSecret = process.env['JWT_SECRET'] || 'your-secret-key'
    const jwtToken = jwt.sign(
      { 
        userId: user.id, 
        email: user.email,
        role: user.role 
      },
      jwtSecret,
      { expiresIn: '8h' }
    )

    // Gerar refresh token
    const refreshToken = jwt.sign(
      { userId: user.id, type: 'refresh' },
      jwtSecret,
      { expiresIn: '7d' }
    )

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        },
        token: jwtToken,
        refreshToken
      }
    })
  } catch (error) {
    console.error('Erro na verificação do token Google:', error)
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

// POST /api/auth/refresh - Renovar token
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token não fornecido'
      })
    }

    const jwtSecret = process.env['JWT_SECRET'] || 'your-secret-key'
    
    try {
      const decoded = jwt.verify(refreshToken, jwtSecret) as any
      
      if (decoded.type !== 'refresh') {
        return res.status(400).json({
          success: false,
          message: 'Token inválido'
        })
      }

      // Buscar usuário
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId }
      })

      if (!user || !user.isActive) {
        return res.status(404).json({
          success: false,
          message: 'Usuário não encontrado ou inativo'
        })
      }

      // Gerar novo token
      const newToken = jwt.sign(
        { 
          userId: user.id, 
          email: user.email,
          role: user.role 
        },
        jwtSecret,
        { expiresIn: '8h' }
      )

      res.json({
        success: true,
        data: {
          token: newToken
        }
      })
    } catch (jwtError) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token inválido'
      })
    }
  } catch (error) {
    console.error('Erro ao renovar token:', error)
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

// GET /api/auth/me - Buscar usuário atual
router.get('/me', async (req, res) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Token não fornecido'
      })
    }

    const token = authHeader.substring(7)
    const jwtSecret = process.env['JWT_SECRET'] || 'your-secret-key'
    
    try {
      const decoded = jwt.verify(token, jwtSecret) as any
      
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true
        }
      })

      if (!user || !user.isActive) {
        return res.status(404).json({
          success: false,
          message: 'Usuário não encontrado ou inativo'
        })
      }

      res.json({
        success: true,
        data: user
      })
    } catch (jwtError) {
      return res.status(401).json({
        success: false,
        message: 'Token inválido'
      })
    }
  } catch (error) {
    console.error('Erro ao buscar usuário atual:', error)
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

export default router