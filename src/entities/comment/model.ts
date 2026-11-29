export type Sentiment = 'positive' | 'negative'

export type CommentAnalysis = {
  id: string
  text: string
  sentiment: Sentiment
  createdAt: string
}
export type CommentResponse = {
  id: number
  text: string
  sentiment: Sentiment
  created_at: string
  user_id: number
}

export function mapCommentResponse(comment: CommentResponse): CommentAnalysis {
  return {
    id: String(comment.id),
    text: comment.text,
    sentiment: comment.sentiment,
    createdAt: comment.created_at,
  }
}
