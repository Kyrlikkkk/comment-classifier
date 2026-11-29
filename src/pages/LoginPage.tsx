import { useState, type SubmitEvent } from 'react'
import { Alert, Box, Button, Card, Container, TextField, Typography } from '@mui/material'
import { Link, useNavigate } from 'react-router-dom'
import {
  ACCESS_TOKEN_KEY,
  CURRENT_USER_KEY,
  REFRESH_TOKEN_KEY,
  type LoginResponse,
  type User,
} from '../entities/user/model'
import { authenticatedFetch } from '../shared/api'

function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function handleLogin(event: SubmitEvent<HTMLFormElement>) {
  event.preventDefault()
  setError('')

  try {
    const response = await fetch('http://127.0.0.1:8000/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      setError(
        typeof data.detail === 'string'
          ? data.detail
          : 'Проверьте электронную почту и пароль',
      )
      return
    }

    const tokens = data as LoginResponse

    localStorage.setItem(ACCESS_TOKEN_KEY, tokens.access_token)
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh_token)

    const userResponse = await authenticatedFetch('/auth/me')

    if (!userResponse.ok) {
      setError('Вход выполнен, но не удалось загрузить данные профиля')
      return
    }

    const user = (await userResponse.json()) as User

    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user))
    localStorage.removeItem('comment-classifier-user')
    navigate('/profile')
  } catch {
    setError('Не удалось связаться с сервером. Проверьте, запущен ли backend.')
  }
}

  return (
    <Container maxWidth="sm" className="page-enter" sx={{ py: { xs: 4, sm: 7 } }}>
      <Card className="form-card" sx={{ p: { xs: 3, sm: 5 } }}>
        <Typography variant="overline" color="primary.main">Рады вас видеть</Typography>
        <Typography variant="h4" sx={{ mb: 1, fontWeight: 700 }}>Вход</Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>Войдите в аккаунт</Typography>
        <Box component="form" onSubmit={handleLogin}>
          <TextField label="Электронная почта" type="email" value={email} onChange={e => setEmail(e.target.value)} fullWidth required sx={{ mb: 2 }} />
          <TextField label="Пароль" type="password" value={password} onChange={e => setPassword(e.target.value)} fullWidth required sx={{ mb: 2.5 }} />
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Button type="submit" variant="contained" size="large" fullWidth>Войти</Button>
        </Box>
        <Typography sx={{ mt: 3 }} color="text.secondary">Нет аккаунта? <Link to="/register">Зарегистрироваться</Link></Typography>
      </Card>
    </Container>
  )
}

export default LoginPage
