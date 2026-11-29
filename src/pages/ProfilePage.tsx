import { useState, useEffect } from 'react'
import { Alert, Box, Button, Card, Chip, Container, Dialog, DialogActions, DialogContent, DialogTitle, Divider, TextField, Typography } from '@mui/material'
import { Link, useNavigate } from 'react-router-dom'
import { classifySentiment, mapCommentResponse, type CommentAnalysis, type CommentResponse } from '../entities/comment/model'
import { CURRENT_USER_KEY, getCurrentUser, ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, type User } from '../entities/user/model'
import { authenticatedFetch } from '../shared/api'

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

function CommentCard({
  item,
  onEdit,
  onDelete,
}: {
  item: CommentAnalysis
  onEdit: (item: CommentAnalysis) => void
  onDelete: (id: string) => void
}) {
  const positive = item.sentiment === 'positive'
  return <Card variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
    <Typography sx={{ mb: 1 }}>{item.text}</Typography>
    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
      <Chip label={positive ? 'Положительный' : 'Отрицательный'} color={positive ? 'success' : 'error'} size="small" />
      <Typography variant="caption" color="text.secondary">{formatDate(item.createdAt)}</Typography>
      <Button size="small" onClick={() => onEdit(item)}>
        Изменить
      </Button>
      <Button color="error" size="small" onClick={() => onDelete(item.id)}>
        Удалить
      </Button>
    </Box>
  </Card>
}

function ProfilePage() {
  const navigate = useNavigate()
  const [showHistory, setShowHistory] = useState(false)
  const [user, setUser] = useState(getCurrentUser)
  const [profileError, setProfileError] = useState('')
  const [history, setHistory] = useState<CommentAnalysis[]>([])
  const [editingComment, setEditingComment] = useState<CommentAnalysis | null>(null)
  const [editText, setEditText] = useState('')
  const [editError, setEditError] = useState('')
  const [editLoading, setEditLoading] = useState(false)
  useEffect(() => {
  let active = true

  async function loadCurrentUser() {
    try {
      const response = await authenticatedFetch('/auth/me')

      if (!active) return

      if (!response.ok) {
        if (response.status === 401) {
          setUser(null)
          localStorage.removeItem(CURRENT_USER_KEY)
          localStorage.removeItem(ACCESS_TOKEN_KEY)
          localStorage.removeItem(REFRESH_TOKEN_KEY)
        } else {
          setProfileError('Не удалось загрузить данные профиля')
        }
        return
      }

      const currentUser = (await response.json()) as User

      if (!active) return

      setUser(currentUser)
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentUser))

      const commentsResponse = await authenticatedFetch('/comments/')

      if (!commentsResponse.ok) {
        if (active) {
          setProfileError('Не удалось загрузить историю комментариев')
        }
        return
      }

      const comments = (await commentsResponse.json()) as CommentResponse[]

      if (active) {
        setHistory(comments.map(mapCommentResponse))
      }
    } catch {
      if (active) {
        setProfileError('Не удалось связаться с сервером')
      }
    }
  }

  void loadCurrentUser()

  return () => {
    active = false
  }
}, [])

  async function handleDeleteComment(commentId: string) {
    setProfileError('')

    try {
      const response = await authenticatedFetch(`/comments/${commentId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        setProfileError('Не удалось удалить комментарий')
        return
      }

      setHistory(current =>
        current.filter(comment => comment.id !== commentId),
      )
    } catch {
      setProfileError('Не удалось связаться с сервером')
    }
  }

  function startEditing(comment: CommentAnalysis) {
    setEditingComment(comment)
    setEditText(comment.text)
    setEditError('')
    setShowHistory(false)
  }

  async function handleSaveEdit() {
    if (!editingComment) return

    const text = editText.trim()
    if (!text) {
      setEditError('Введите текст комментария')
      return
    }

    const sentiment = classifySentiment(text)

    setEditLoading(true)
    setEditError('')

    try {
      const response = await authenticatedFetch(`/comments/${editingComment.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, sentiment }),
      })

      if (!response.ok) {
        setEditError('Не удалось сохранить изменения')
        return
      }

      const updatedComment = (await response.json()) as CommentResponse
      const updatedAnalysis = mapCommentResponse(updatedComment)

      setHistory(current =>
        current.map(comment =>
          comment.id === updatedAnalysis.id ? updatedAnalysis : comment,
        ),
      )
      setEditingComment(null)
    } catch {
      setEditError('Не удалось связаться с сервером')
    } finally {
      setEditLoading(false)
    }
  }

  async function handleLogout() {
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)

  if (refreshToken) {
    try {
      await fetch('http://127.0.0.1:8000/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      })
    } catch {
      // Даже если сервер недоступен, очистим данные на клиенте.
    }
  }

  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(CURRENT_USER_KEY)

  navigate('/login')
}

  return (
    <Container maxWidth="md" className="page-enter" sx={{ py: { xs: 4, sm: 7 } }}>
      <Card className="content-card" sx={{ overflow: 'hidden' }}>
        <Box sx={{ p: { xs: 3, sm: 4 }, color: 'white', background: 'linear-gradient(120deg, #3157c8, #5279e5)' }}>
          <Typography variant="overline" sx={{ opacity: 0.8 }}>Ваш аккаунт</Typography>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>Личный кабинет</Typography>
        </Box>
        <Box sx={{ p: { xs: 3, sm: 4 } }}>
          {profileError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {profileError}
            </Alert>
          )}
          {!user ? <Alert severity="info" action={<Button component={Link} to="/login" color="inherit">Войти</Button>}>
            Чтобы посмотреть профиль, войдите в аккаунт.
          </Alert> : <>
            <Typography variant="h6" sx={{ mb: 2 }}>Данные пользователя</Typography>
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2, mb: 4 }}>
              <Card variant="outlined" sx={{ p: 2.5, flex: 1, borderRadius: 2 }}>
                <Typography variant="caption" color="text.secondary">Имя пользователя</Typography>
                <Typography sx={{ fontWeight: 600 }}>{user.username}</Typography>
              </Card>
              <Card variant="outlined" sx={{ p: 2.5, flex: 1, borderRadius: 2 }}>
                <Typography variant="caption" color="text.secondary">Электронная почта</Typography>
                <Typography sx={{ fontWeight: 600 }}>{user.email}</Typography>
              </Card>
            </Box>
            <Divider sx={{ mb: 3 }} />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">Последние запросы</Typography>
              <Chip label={`${history.length} всего`} variant="outlined" />
            </Box>
            {history.length === 0 ? <Alert severity="info">История пока пуста. Попробуйте проанализировать комментарий.</Alert> :
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>{history.slice(0, 2).map(item => <CommentCard key={item.id} item={item} onEdit={startEditing} onDelete={handleDeleteComment} />)}</Box>}
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 1.5, mt: 3 }}>
              <Button component={Link} to="/classifier" variant="contained">Новый анализ</Button>
              <Button variant="outlined" onClick={() => setShowHistory(true)} disabled={history.length === 0}>Вся история</Button>
              <Button color="inherit" onClick={handleLogout} sx={{ ml: { sm: 'auto' } }}>Выйти</Button>
            </Box>
          </>}
        </Box>
      </Card>
      <Dialog open={showHistory} onClose={() => setShowHistory(false)} fullWidth maxWidth="sm">
        <DialogTitle>История запросов</DialogTitle>
        <DialogContent dividers><Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>{history.map(item => <CommentCard key={item.id} item={item} onEdit={startEditing} onDelete={handleDeleteComment} />)}</Box></DialogContent>
        <DialogActions><Button onClick={() => setShowHistory(false)}>Закрыть</Button></DialogActions>
      </Dialog>
      <Dialog
        open={editingComment !== null}
        onClose={() => {
          if (!editLoading) setEditingComment(null)
        }}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Редактировать комментарий</DialogTitle>
        <DialogContent dividers>
          {editError && <Alert severity="error" sx={{ mb: 2 }}>{editError}</Alert>}
          <TextField
            autoFocus
            label="Текст комментария"
            value={editText}
            onChange={event => setEditText(event.target.value)}
            fullWidth
            multiline
            minRows={3}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditingComment(null)} disabled={editLoading}>
            Отмена
          </Button>
          <Button
            variant="contained"
            onClick={handleSaveEdit}
            disabled={editLoading || !editText.trim()}
          >
            {editLoading ? 'Сохраняем…' : 'Сохранить'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  )
}

export default ProfilePage
