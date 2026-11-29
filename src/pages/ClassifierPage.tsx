import { useEffect, useState, type SubmitEvent } from 'react'
import { Alert, Button, Card, CircularProgress, Container, Stack, TextField, Typography } from '@mui/material'
import { authenticatedFetch } from '../shared/api'
import { mapCommentResponse, type CommentAnalysis, type CommentResponse } from '../entities/comment/model'

const negativeWords = ['плохо', 'ужасно', 'ненавижу', 'плохой', 'отвратительно', 'ужасный', 'не понрав']

function ClassifierPage() {
  const [comment, setComment] = useState('')
  const [result, setResult] = useState<CommentAnalysis | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [historyCount, setHistoryCount] = useState(0)

  useEffect(() => {
    let active = true

    async function loadHistoryCount() {
      try {
        const response = await authenticatedFetch('/comments/')

        if (!response.ok) {
          if (response.status === 401) {
            setError('Войдите в аккаунт, чтобы сохранять историю')
          }
          return
        }

        const comments = (await response.json()) as CommentResponse[]

        if (active) {
          setHistoryCount(comments.length)
        }
      } catch {
        if (active) {
          setError('Не удалось загрузить историю с сервера')
        }
      }
    }

    void loadHistoryCount()

    return () => {
      active = false
    }
  }, [])

  function handleAnalyze(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = comment.trim()
    if (!text) {
      setError('Введите комментарий для анализа')
      setResult(null)
      return
    }

    setError('')
    setResult(null)
    setLoading(true)
    window.setTimeout(async () => {
      try {
        const lowerText = text.toLowerCase()
        const sentiment: CommentAnalysis['sentiment'] = negativeWords.some(word => lowerText.includes(word)) ? 'negative' : 'positive'
        const response = await authenticatedFetch('/comments/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, sentiment }),
        })

        if (!response.ok) {
          setError(
            response.status === 401
              ? 'Войдите в аккаунт, чтобы сохранить анализ'
              : 'Не удалось сохранить анализ',
          )
          return
        }

        const savedComment = (await response.json()) as CommentResponse
        setResult(mapCommentResponse(savedComment))
        setHistoryCount(count => count + 1)
      } catch {
        setError('Не удалось связаться с сервером')
      } finally {
        setLoading(false)
      }
    }, 350)
  }

  return (
    <Container maxWidth="md" className="page-enter" sx={{ py: { xs: 4, sm: 7 } }}>
      <Card className="content-card" sx={{ p: { xs: 3, sm: 5 } }}>
        <Typography variant="overline" color="primary.main">Быстрый анализ</Typography>
        <Typography variant="h4" sx={{ mb: 1, fontWeight: 700 }}>Классификатор комментариев</Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>Введите отзыв — определим его тональность и сохраним результат в истории вашего аккаунта.</Typography>
        <Stack component="form" onSubmit={handleAnalyze} spacing={2}>
          <TextField label="Комментарий" placeholder="Например: Отличный товар, всё понравилось!" multiline minRows={5} maxRows={10} value={comment} onChange={event => { setComment(event.target.value); setError('') }} error={Boolean(error)} helperText={error} fullWidth />
          <Button type="submit" variant="contained" size="large" disabled={loading} sx={{ alignSelf: 'flex-start', minWidth: 190 }}>
            {loading ? <><CircularProgress size={20} color="inherit" sx={{ mr: 1 }} />Анализируем…</> : 'Анализировать'}
          </Button>
        </Stack>
        {result && <Alert className="result-enter" severity={result.sentiment === 'positive' ? 'success' : 'error'} sx={{ mt: 3 }}>
          Результат: <strong>{result.sentiment === 'positive' ? 'Положительный' : 'Отрицательный'}</strong>
        </Alert>}
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 3 }}>
          Сохранено в истории: {historyCount}.
        </Typography>
      </Card>
    </Container>
  )
}

export default ClassifierPage
