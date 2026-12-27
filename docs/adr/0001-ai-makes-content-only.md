# The AI makes content only; the app draws the quiz

Before the app, Claude wrote a whole HTML quiz file for every lesson. Instead, the AI now returns only content as JSON (notes, words, questions) and the React app draws every screen, the quiz included. This is cheaper and faster per lesson, every quiz looks and works the same, and the app can store each answer, which a one-off HTML file cannot.

**Consequences:** a new kind of question needs both a new JSON shape and new UI code; the AI cannot invent one on its own.
