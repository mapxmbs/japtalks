import express from 'express'
import jwt from 'jsonwebtoken'
import { OAuth2Client } from 'google-auth-library'

const router = express.Router()

// Configuração do Google OAuth
const client = new OAuth2Client(process.env['GOOGLE_CLIENT_ID'])
const isDevelopment = process.env['NODE_ENV'] === 'development'

// Configurar cache de chaves públicas do Google
client.on('tokens', (tokens) => {
  console.log('🔑 Tokens Google recebidos:', tokens)
})

// Simular usuários em memória para teste
const users: any[] = []

// GET /api/auth/google/verify - Debug endpoint
router.get('/verify', (_req, res) => {
  res.json({
    success: true,
    message: 'Endpoint Google Auth funcionando',
    method: 'GET',
    timestamp: new Date().toISOString()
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

    // Verificar o token com o Google
    const googleClientId = process.env['GOOGLE_CLIENT_ID']
    if (!googleClientId) {
      return res.status(500).json({
        success: false,
        message: 'GOOGLE_CLIENT_ID não configurado'
      })
    }

    // Verificação real do token Google
    console.log('Verificando token Google real...')
    console.log('Token recebido (primeiros 50 chars):', token.substring(0, 50))
    console.log('Google Client ID:', googleClientId)
    
    let payload
    try {
      console.log('🔍 Verificando token Google...')
      const ticket = await client.verifyIdToken({
        idToken: token,
        audience: [googleClientId, 'japhub-auth-85ea4'] // Incluir project ID do Firebase
      })
      
      payload = ticket.getPayload()
      console.log('✅ Verificação do Google bem-sucedida!')
    } catch (googleError) {
      console.error('❌ ERRO na verificação do Google:', googleError)
      
      // Tentar novamente com retry
      console.log('🔄 Tentando novamente...')
      try {
        await new Promise(resolve => setTimeout(resolve, 1000))
        
        const retryTicket = await client.verifyIdToken({
          idToken: token,
          audience: googleClientId
        })
        
        payload = retryTicket.getPayload()
        console.log('✅ Verificação do Google bem-sucedida na segunda tentativa!')
      } catch (retryError) {
        console.error('❌ Erro persistente na verificação do Google:', retryError)
        console.error('Detalhes do erro:', {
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

    console.log('Token Google verificado com sucesso:', {
      email: payload.email,
      name: payload.name,
      email_verified: payload.email_verified,
      sub: payload.sub,
      given_name: payload.given_name,
      family_name: payload.family_name,
      full_payload: payload
    })

    const { email, name, email_verified, given_name, family_name } = payload
    
    // Debug: verificar se name está vindo do Google
    console.log('Dados extraídos do payload:', {
      email,
      name,
      given_name,
      family_name,
      name_type: typeof name,
      name_is_undefined: name === undefined,
      name_is_null: name === null,
      name_is_empty: name === ''
    })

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
      return res.status(403).json({
        success: false,
        message: 'Domínio não autorizado'
      })
    }

    // SEMPRE criar/atualizar usuário com dados reais do Google
    // Remover usuário existente se houver (para forçar atualização)
    const existingUserIndex = users.findIndex(u => u.email === email)
    if (existingUserIndex !== -1) {
      users.splice(existingUserIndex, 1)
      console.log('Usuário antigo removido, criando novo com dados reais')
    }

    // Criar nome completo a partir dos dados do Google
    let fullName = name
    if (!fullName && (given_name || family_name)) {
      fullName = `${given_name || ''} ${family_name || ''}`.trim()
    }
    if (!fullName) {
      fullName = email.split('@')[0]
    }
    
    console.log('Nome final criado:', {
      original_name: name,
      given_name,
      family_name,
      full_name: fullName
    })

    // Criar usuário com dados reais do Google
    const user = {
      id: `user_${Date.now()}`,
      email,
      name: fullName,
      role: 'user',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      googleId: payload.sub, // ID único do Google
      picture: payload.picture, // Foto do perfil
      locale: payload.locale // Idioma preferido
    }
    users.push(user)
    console.log('Usuário criado/atualizado com dados reais do Google:', {
      email: user.email,
      name: user.name,
      googleId: user.googleId,
      picture: user.picture
    })

    // Gerar JWT
    const jwtSecret = process.env['JWT_SECRET'] || 'japhub-jwt-secret-key-2024'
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
    const jwtRefreshSecret = process.env['JWT_REFRESH_SECRET'] || 'japhub-refresh-secret-key-2024'
    const refreshToken = jwt.sign(
      { userId: user.id, type: 'refresh' },
      jwtRefreshSecret,
      { expiresIn: '30d' }
    )

    return res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          googleId: user.googleId,
          picture: user.picture,
          locale: user.locale,
          isActive: user.isActive,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        },
        token: jwtToken,
        refreshToken
      }
    })
  } catch (error) {
    console.error('Erro na verificação do token Google:', error)
    console.error('Stack trace:', error instanceof Error ? error.stack : 'No stack trace')
    
    // Tratamento específico para erros do Google Auth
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
    }
    
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor',
      error: process.env['NODE_ENV'] === 'development' ? (error as Error).message : undefined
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

    const jwtRefreshSecret = process.env['JWT_REFRESH_SECRET'] || 'japhub-refresh-secret-key-2024'
    
    try {
      const decoded = jwt.verify(refreshToken, jwtRefreshSecret) as any
      
      if (decoded.type !== 'refresh') {
        return res.status(400).json({
          success: false,
          message: 'Token inválido'
        })
      }

      // Buscar usuário em memória
      const user = users.find(u => u.id === decoded.userId)

      if (!user || !user.isActive) {
        return res.status(404).json({
          success: false,
          message: 'Usuário não encontrado ou inativo'
        })
      }

      // Gerar novo access token
      const jwtSecret = process.env['JWT_SECRET'] || 'japhub-jwt-secret-key-2024'
      const newToken = jwt.sign(
        {
          userId: user.id,
          email: user.email,
          role: user.role
        },
        jwtSecret,
        { expiresIn: '8h' }
      )

      // Rotacionar refresh token
      const newRefreshToken = jwt.sign(
        { userId: user.id, type: 'refresh' },
        jwtRefreshSecret,
        { expiresIn: '30d' }
      )

      return res.json({
        success: true,
        data: {
          token: newToken,
          refreshToken: newRefreshToken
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
    return res.status(500).json({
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
    const jwtSecret = process.env['JWT_SECRET'] || 'japhub-jwt-secret-key-2024'
    
    try {
      const decoded = jwt.verify(token, jwtSecret) as any
      
      const user = users.find(u => u.id === decoded.userId)

      if (!user || !user.isActive) {
        return res.status(404).json({
          success: false,
          message: 'Usuário não encontrado ou inativo'
        })
      }

      return res.json({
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
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    })
  }
})

export default router
