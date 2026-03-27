import express from 'express'
import jwt from 'jsonwebtoken'
import { OAuth2Client } from 'google-auth-library'
import { prisma } from '../lib/prisma'
import { logger } from '../utils/logger'
import { ModulePermissionService } from '../services/modulePermissionService'

const router = express.Router()

// Configuração do Google OAuth
const client = new OAuth2Client(process.env['GOOGLE_CLIENT_ID'])
const isDevelopment = process.env['NODE_ENV'] === 'development'

// Configurar cache de chaves públicas do Google
client.on('tokens', (tokens) => {
  logger.info('🔑 Tokens Google recebidos', { tokens })
})

// GET /api/auth/google/verify - Debug endpoint
router.get('/verify', (_req, res) => {
  res.json({
    success: true,
    message: 'Endpoint Google Auth funcionando',
    method: 'GET',
    timestamp: new Date().toISOString(),
    clientId: process.env['GOOGLE_CLIENT_ID'] ? 'Configurado' : 'Não configurado'
  })
})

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

    // Verificar configuração do Google
    const googleClientId = process.env['GOOGLE_CLIENT_ID']
    if (!googleClientId) {
      logger.error('GOOGLE_CLIENT_ID não configurado')
      return res.status(500).json({
        success: false,
        message: 'Configuração do Google OAuth não encontrada'
      })
    }

    logger.info('Verificando token Google', {
      tokenPreview: token.substring(0, 50),
      clientId: googleClientId
    })
    
    let payload
    try {
      // Verificar o token com o Google (aceita tokens do Firebase)
      const ticket = await client.verifyIdToken({
        idToken: token,
        audience: [googleClientId, 'japhub-auth-85ea4'] // Incluir project ID do Firebase
      })
      
      payload = ticket.getPayload()
      logger.info('✅ Verificação do Google bem-sucedida', {
        email: payload?.email,
        name: payload?.name,
        aud: payload?.aud
      })
    } catch (googleError) {
      logger.error('❌ ERRO na verificação do Google', { error: googleError })
      
      // Tentar novamente com retry e diferentes audiences
      logger.info('🔄 Tentando novamente com diferentes audiences...')
      try {
        await new Promise(resolve => setTimeout(resolve, 1000))
        
        // Tentar com apenas o client ID
        const retryTicket = await client.verifyIdToken({
          idToken: token,
          audience: googleClientId
        })
        
        payload = retryTicket.getPayload()
        logger.info('✅ Verificação do Google bem-sucedida na segunda tentativa', {
          email: payload?.email,
          name: payload?.name,
          aud: payload?.aud
        })
      } catch (retryError) {
        logger.error('❌ Erro persistente na verificação do Google', { error: retryError })
        
        // Log detalhado para debug
        logger.error('Detalhes do erro:', {
          errorMessage: (retryError as Error).message,
          tokenLength: token.length,
          tokenStart: token.substring(0, 20),
          tokenEnd: token.substring(token.length - 20)
        })
        
        return res.status(400).json({
          success: false,
          message: 'Token Google inválido ou expirado',
          error: isDevelopment ? (retryError as Error).message : undefined
        })
      }
    }
    
    if (!payload) {
      return res.status(400).json({
        success: false,
        message: 'Token inválido'
      })
    }

    const { email, name, email_verified, given_name, family_name, sub, picture, locale } = payload
    
    // Verificar se o email está verificado
    if (!email || !email_verified) {
      return res.status(400).json({
        success: false,
        message: 'Email não verificado'
      })
    }

    // Verificar se o domínio é permitido
    const allowedDomains = process.env['ALLOWED_DOMAINS']?.split(',') || ['japura.com.br']
    const domain = email.split('@')[1]
    
    if (!allowedDomains.includes(domain || '')) {
      logger.warn('Tentativa de login com domínio não autorizado', { email, domain })
      return res.status(403).json({
        success: false,
        message: 'Domínio não autorizado'
      })
    }

    // Criar nome completo a partir dos dados do Google
    let fullName: string = name || ''
    if (!fullName && (given_name || family_name)) {
      fullName = `${given_name || ''} ${family_name || ''}`.trim()
    }
    if (!fullName && email && typeof email === 'string') {
      const emailPrefix = email.split('@')[0]
      fullName = emailPrefix || ''
    }
    // Fallback final se ainda não tiver nome
    if (!fullName) {
      fullName = 'Usuário Google'
    }

    // Buscar ou criar usuário no banco de dados
    let user = await prisma.user.findUnique({
      where: { email },
      include: {
        modulePermissions: true,
        appAccess: true,
      }
    })

    if (!user) {
      // Criar novo usuário
      user = await prisma.user.create({
        data: {
          email,
          name: fullName,
          passwordHash: 'google-oauth-user', // Senha temporária para usuários OAuth
          role: 'user', // Role padrão
          isActive: true,
          department: null, // Pode ser preenchido posteriormente
          googleId: sub || null, // ID único do Google
          picture: picture || null, // Foto do perfil
          locale: locale || null, // Idioma preferido
          lastLoginAt: new Date()
        },
        include: {
          modulePermissions: true,
          appAccess: true,
        }
      })
      logger.info('✅ Novo usuário criado via Google OAuth', {
        email: user.email,
        name: user.name,
        googleId: user.googleId
      })

      // Criar permissões padrão dos módulos (JAPPAY e JAPFINANCE) para o novo usuário
      try {
        await ModulePermissionService.createDefaultModulePermissions(user.id)
        logger.info('✅ Permissões padrão dos módulos criadas para novo usuário via Google OAuth', {
          email: user.email,
          userId: user.id
        })
      } catch (error) {
        logger.error('Erro ao criar permissões padrão dos módulos para novo usuário', {
          email: user.email,
          userId: user.id,
          error
        })
      }

      // Conceder acesso ao JAPForm (submission-app) por padrão
      try {
        await prisma.appAccess.upsert({
          where: { userId_appName: { userId: user.id, appName: 'submission' } },
          update: { hasAccess: true },
          create: { userId: user.id, appName: 'submission', hasAccess: true },
        })
      } catch (error) {
        logger.warn('Erro ao conceder acesso padrão ao JAPForm (não crítico)', { userId: user.id, error })
      }
    } else {
      // Verificar se é um usuário pendente (criado antes da autenticação Google)
      const isPendingUser = user.passwordHash === 'pending-google-auth'
      
      if (isPendingUser) {
        // Atualizar usuário pendente com dados do Google, preservando permissões existentes
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            name: fullName,
            passwordHash: 'google-oauth-user', // Atualizar marcador para usuário autenticado
            googleId: sub || null,
            picture: picture || null,
            locale: locale || null,
            isActive: true,
            lastLoginAt: new Date()
          },
          include: {
            modulePermissions: true,
            appAccess: true,
          }
        })
        logger.info('✅ Usuário pendente atualizado com dados do Google', {
          email: user.email,
          name: user.name,
          googleId: user.googleId,
          hasModulePermissions: user.modulePermissions.length > 0,
          hasAppAccess: user.appAccess.length > 0
        })

        // Verificar se já tem permissões dos módulos, caso contrário criar
        const hasJappayPermission = user.modulePermissions.some(
          p => p.moduleName === 'jappay'
        )
        const hasJapfinancePermission = user.modulePermissions.some(
          p => p.moduleName === 'japfinance'
        )
        if (!hasJappayPermission || !hasJapfinancePermission) {
          try {
            await ModulePermissionService.createDefaultModulePermissions(user.id)
            logger.info('✅ Permissões padrão dos módulos criadas para usuário pendente no primeiro login', {
              email: user.email,
              userId: user.id
            })
          } catch (error) {
            logger.error('Erro ao criar permissões padrão dos módulos para usuário pendente', {
              email: user.email,
              userId: user.id,
              error
            })
          }
        }

        // Garantir acesso ao JAPForm (submission-app)
        const hasSubmissionAccess = user.appAccess.some(
          (a: any) => a.appName === 'submission' && a.hasAccess
        )
        if (!hasSubmissionAccess) {
          try {
            await prisma.appAccess.upsert({
              where: { userId_appName: { userId: user.id, appName: 'submission' } },
              update: { hasAccess: true },
              create: { userId: user.id, appName: 'submission', hasAccess: true },
            })
          } catch (error) {
            logger.warn('Erro ao conceder acesso padrão ao JAPForm (não crítico)', { userId: user.id, error })
          }
        }
      } else {
        // Atualizar dados do usuário existente (já autenticado anteriormente)
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            name: fullName,
            googleId: sub || null,
            picture: picture || null,
            locale: locale || null,
            isActive: true, // Reativar se estava inativo
            lastLoginAt: new Date()
          },
          include: {
            modulePermissions: true,
            appAccess: true,
          }
        })
        logger.info('✅ Usuário atualizado via Google OAuth', {
          email: user.email,
          name: user.name,
          googleId: user.googleId
        })

        // Garantir acesso ao JAPForm (submission-app) para usuários existentes
        const hasSubmissionAccess = user.appAccess.some(
          (a: any) => a.appName === 'submission' && a.hasAccess
        )
        if (!hasSubmissionAccess) {
          try {
            await prisma.appAccess.upsert({
              where: { userId_appName: { userId: user.id, appName: 'submission' } },
              update: { hasAccess: true },
              create: { userId: user.id, appName: 'submission', hasAccess: true },
            })
          } catch (error) {
            logger.warn('Erro ao conceder acesso padrão ao JAPForm (não crítico)', { userId: user.id, error })
          }
        }
      }
    }

    // Gerar JWT (usar 'id' para manter compatibilidade com /api/auth/me)
    const jwtSecret = process.env['JWT_SECRET'] || 'japhub-jwt-secret-key-2024'
    const jwtToken = jwt.sign(
      { 
        id: user.id, 
        email: user.email,
        role: user.role 
      },
      jwtSecret,
      { expiresIn: '8h' }
    )

    // Gerar refresh token (usar JWT_REFRESH_SECRET para compatibilidade com /api/auth/refresh)
    const jwtRefreshSecret = process.env['JWT_REFRESH_SECRET'] || 'japhub-refresh-secret-key-2024'
    const refreshToken = jwt.sign(
      { userId: user.id, id: user.id, type: 'refresh' },
      jwtRefreshSecret,
      { expiresIn: '30d' }
    )

    logger.info('✅ Login Google bem-sucedido', {
      email: user.email,
      name: user.name,
      role: user.role
    })

    return res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          department: user.department,
          googleId: user.googleId,
          picture: user.picture,
          locale: user.locale,
          isActive: user.isActive,
          lastLoginAt: user.lastLoginAt,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        },
        token: jwtToken,
        refreshToken
      }
    })
  } catch (error) {
    logger.error('❌ Erro na verificação do token Google', { 
      error,
      errorMessage: (error as Error)?.message,
      errorName: (error as Error)?.name,
      errorStack: (error as Error)?.stack?.substring(0, 500)
    })
    
    if (error instanceof Error) {
      if (error.message.includes('No pem found for envelope')) {
        return res.status(400).json({
          success: false,
          message: 'Token Google inválido ou expirado'
        })
      }
      if (error.message.includes('Wrong number of segments')) {
        return res.status(400).json({
          success: false,
          message: 'Formato de token inválido'
        })
      }
      if (error.message.includes('Invalid value') || error.message.includes('prisma')) {
        logger.error('❌ Erro de banco de dados no Google Auth', { 
          message: error.message,
          name: error.name 
        })
        return res.status(500).json({
          success: false,
          message: 'Erro ao processar dados do usuário',
          error: isDevelopment ? error.message : undefined
        })
      }
    }
    
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor',
      error: isDevelopment ? (error as Error).message : undefined
    })
  }
})

// POST /api/auth/google/refresh - Renovar token
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token não fornecido'
      })
    }

    const jwtSecret = process.env['JWT_SECRET'] || 'japhub-jwt-secret-key-2024'
    const jwtRefreshSecret = process.env['JWT_REFRESH_SECRET'] || 'japhub-refresh-secret-key-2024'
    
    try {
      const decoded = jwt.verify(refreshToken, jwtRefreshSecret) as any
      
      if (decoded.type !== 'refresh') {
        return res.status(400).json({
          success: false,
          message: 'Token inválido'
        })
      }

      const userId = decoded.id || decoded.userId
      const user = await prisma.user.findUnique({
        where: { id: userId }
      })

      if (!user || !user.isActive) {
        return res.status(404).json({
          success: false,
          message: 'Usuário não encontrado ou inativo'
        })
      }

      const newToken = jwt.sign(
        { 
          id: user.id, 
          email: user.email,
          role: user.role 
        },
        jwtSecret,
        { expiresIn: '8h' }
      )

      // Rotacionar refresh token para manter sessão ativa indefinidamente
      const newRefreshToken = jwt.sign(
        { userId: user.id, id: user.id, type: 'refresh' },
        jwtRefreshSecret,
        { expiresIn: '30d' }
      )

      logger.info('✅ Token renovado com sucesso', { email: user.email })

      return res.json({
        success: true,
        accessToken: newToken,
        refreshToken: newRefreshToken
      })
    } catch (jwtError) {
      logger.warn('❌ Refresh token inválido', { error: jwtError })
      return res.status(401).json({
        success: false,
        message: 'Refresh token inválido'
      })
    }
  } catch (error) {
    logger.error('Erro ao renovar token', { error })
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

// GET /api/auth/google/me - Buscar usuário atual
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
    const jwtSecret = process.env['JWT_SECRET'] || 'japhub-jwt-secret-key-2024'
    
    try {
      const decoded = jwt.verify(token, jwtSecret) as any
      
      const userId = decoded.id || decoded.userId
      const user = await prisma.user.findUnique({
        where: { id: userId }
      })

      if (!user || !user.isActive) {
        return res.status(404).json({
          success: false,
          message: 'Usuário não encontrado ou inativo'
        })
      }

      return res.json({
        success: true,
        data: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          department: user.department,
          googleId: user.googleId,
          picture: user.picture,
          locale: user.locale,
          isActive: user.isActive,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        }
      })
    } catch (jwtError) {
      logger.warn('❌ Token JWT inválido', { error: jwtError })
      return res.status(401).json({
        success: false,
        message: 'Token inválido'
      })
    }
  } catch (error) {
    logger.error('Erro ao buscar usuário atual', { error })
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

export default router