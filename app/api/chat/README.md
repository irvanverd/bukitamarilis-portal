# Chat API

`POST /api/chat`

Request:
```json
{
  "message": "Siapa Ketua RT?",
  "history": [
    { "role": "user", "content": "Halo" },
    { "role": "assistant", "content": "Halo, ada yang bisa dibantu?" }
  ]
}
```

Response:
```json
{ "answer": "Ketua RT 07/XIV Bukit Amarilis adalah Dani Suhasni." }
```

API key hanya dibaca server-side. Jangan menambahkan prefix `NEXT_PUBLIC_` pada `GROQ_API_KEY`.
