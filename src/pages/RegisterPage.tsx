import { useState, type SubmitEvent } from 'react'
import { Alert, Box, Button, Card, Container, TextField, Typography } from '@mui/material'
import { Link, useNavigate } from 'react-router-dom'


function RegisterPage() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  async function handleRegister(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (username.trim().length < 3) {
      setError('Имя пользователя должно содержать не менее 3 символов')
      return
    }

    if (password.length < 8) {
      setError('Пароль должен содержать не менее 8 символов')
      return
    }
    if (password !== confirmPassword) {
      setError('Пароли не совпадают')
      return
    }
    try {
    const response = await fetch('http://127.0.0.1:8000/users/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: username.trim(),
        email: email.trim().toLowerCase(),
        password,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      setError(
        typeof data.detail === 'string'
          ? data.detail
          : 'Не удалось зарегистрироваться. Проверьте введённые данные.',
      )
      return
    }

    setSuccess(true)
    window.setTimeout(() => navigate('/login'), 900)
  } catch {
    setError('Не удалось связаться с сервером. Проверьте, запущен ли backend.')
  }
}

  return (
    <Container maxWidth="sm" className="page-enter" sx={{ py: { xs: 4, sm: 7 } }}>
      <Card className="form-card" sx={{ p: { xs: 3, sm: 5 } }}>
        <Typography variant="overline" color="primary.main">Создать аккаунт</Typography>
        <Typography variant="h4" sx={{ mb: 1, fontWeight: 700 }}>Регистрация</Typography>
        <Box component="form" onSubmit={handleRegister}>
          <TextField label="Имя пользователя" value={username} onChange={e => setUsername(e.target.value)} fullWidth required slotProps={{ htmlInput: { minLength: 3 } }} sx={{ mb: 2 }} />
          <TextField label="Электронная почта" type="email" value={email} onChange={e => setEmail(e.target.value)} fullWidth required sx={{ mb: 2 }} />
          <TextField label="Пароль" type="password" value={password} onChange={e => setPassword(e.target.value)} fullWidth required slotProps={{ htmlInput: { minLength: 8 } }} sx={{ mb: 2 }} />
          <TextField label="Подтверждение пароля" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} fullWidth required sx={{ mb: 2.5 }} />
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          {success && <Alert severity="success" sx={{ mb: 2 }}>Аккаунт создан. Переходим ко входу…</Alert>}
          <Button type="submit" variant="contained" size="large" fullWidth>Зарегистрироваться</Button>
        </Box>
        <Typography sx={{ mt: 3 }} color="text.secondary">Уже есть аккаунт? <Link to="/login">Войти</Link></Typography>
      </Card>
    </Container>
  )
}

export default RegisterPage
