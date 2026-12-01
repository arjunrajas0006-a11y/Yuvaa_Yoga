import { useEffect, useState } from "react";
import api from "../api";

export default function Tests() {
  const [tests, setTests] = useState([]);
  const [attempt, setAttempt] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingTests, setLoadingTests] = useState(true);

  async function loadTests() {
    setError("");
    setLoadingTests(true);
    try {
      const response = await api.get("/member/tests");
      setTests(response.data.data || []);
    } catch (e) {
      setError(e.response?.data?.message || "Could not load available tests.");
    } finally {
      setLoadingTests(false);
    }
  }

  useEffect(() => { loadTests(); }, []);

  async function startTest(testId) {
    setError("");
    setResult(null);
    try {
      const response = await api.post(`/member/tests/${testId}/attempts`);
      setAttempt(response.data.attempt);
      setQuestions(response.data.questions || []);
      setAnswers({});
    } catch (e) {
      setError(e.response?.data?.message || "Could not start this test.");
    }
  }

  async function chooseAnswer(questionId, option) {
    setAnswers(previous => ({ ...previous, [questionId]: option }));
    try {
      await api.put(`/member/attempts/${attempt.id}/answers/${questionId}`, { selected_option: option });
    } catch (e) {
      setError(e.response?.data?.message || "Could not save your answer.");
    }
  }

  async function submitTest() {
    setBusy(true);
    setError("");
    try {
      const response = await api.post(`/member/attempts/${attempt.id}/submit`);
      const savedResult = await api.get(`/member/attempts/${attempt.id}/result`);
      setResult(savedResult.data.data || response.data.result);
      setAttempt(null);
      setQuestions([]);
    } catch (e) {
      setError(e.response?.data?.message || "Could not submit this test.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page tests-page">
      <section className="section page-header"><div className="container"><p className="eyebrow">MEMBER AREA</p><h1>Online Yoga Tests</h1></div></section>
      <section className="section"><div className="container">
        {error && <p className="error">{error}</p>}
        {result && <p className={result.passed ? "success" : "error"}>Score: {result.score} — {result.passed ? "Passed" : "Not passed"}</p>}
        {!attempt && loadingTests && <p className="content-state" role="status">Loading available tests...</p>}
        {!attempt && !loadingTests && tests.map(test => (
          <article className="test-card" key={test.id}>
            <div><h2>{test.name}</h2><p>{test.description}</p><span className="muted">{test.total_questions} questions · {test.duration_minutes} minutes</span></div>
            <button className="button" onClick={() => startTest(test.id)}>Start test</button>
          </article>
        ))}
        {!attempt && !loadingTests && !tests.length && !error && <p className="content-state">No tests are currently available.</p>}
        {attempt && <div className="test-attempt">
          <h2>Test in progress</h2>
          <p>Deadline: {new Date(attempt.deadline_at).toLocaleString()}</p>
          {questions.map((question, index) => (
            <fieldset className="test-question" key={question.id}>
              <legend>{index + 1}. {question.question_text}</legend>
              {["a", "b", "c", "d"].map(letter => {
                const text = question[`option_${letter}`];
                return text ? <label className="test-option" key={letter}>
                  <input type="radio" name={`question-${question.id}`} checked={answers[question.id] === letter.toUpperCase()}
                    onChange={() => chooseAnswer(question.id, letter.toUpperCase())} />
                  {text}
                </label> : null;
              })}
            </fieldset>
          ))}
          <button className="button" disabled={busy} onClick={submitTest}>{busy ? "Submitting…" : "Submit test"}</button>
        </div>}
      </div></section>
    </main>
  );
}
