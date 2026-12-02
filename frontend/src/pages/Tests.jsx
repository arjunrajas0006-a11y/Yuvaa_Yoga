import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardCheck } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../api";

export default function Tests() {
  const [tests, setTests] = useState([]);
  const [attempt, setAttempt] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [startingTest, setStartingTest] = useState(false);
  const [savingAnswers, setSavingAnswers] = useState(0);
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
    setNotice("");
    setResult(null);
    setStartingTest(true);
    try {
      const response = await api.post(`/member/tests/${testId}/attempts`);
      setAttempt(response.data.attempt);
      setQuestions(response.data.questions || []);
      setAnswers(Object.fromEntries(
        (response.data.answers || []).map(answer => [answer.question_id, answer.selected_option]),
      ));
      setNotice(response.data.resumed ? "Your in-progress attempt has been restored." : "Test started. Your answers save as you go.");
    } catch (e) {
      setError(e.response?.data?.message || "Could not start this test.");
    } finally {
      setStartingTest(false);
    }
  }

  async function chooseAnswer(questionId, option) {
    const previousAnswer = answers[questionId];
    setAnswers(previous => ({ ...previous, [questionId]: option }));
    setError("");
    setNotice("");
    setSavingAnswers(count => count + 1);
    try {
      await api.put(`/member/attempts/${attempt.id}/answers/${questionId}`, { selected_option: option });
      setNotice("Answer saved.");
    } catch (e) {
      setAnswers(current => {
        if (current[questionId] !== option) return current;
        const restored = { ...current };
        if (previousAnswer === undefined) delete restored[questionId];
        else restored[questionId] = previousAnswer;
        return restored;
      });
      setError(e.response?.data?.message || "Could not save your answer.");
    } finally {
      setSavingAnswers(count => Math.max(0, count - 1));
    }
  }

  async function submitTest() {
    if (savingAnswers > 0) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await api.post(`/member/attempts/${attempt.id}/submit`);
      const savedResult = await api.get(`/member/attempts/${attempt.id}/result`);
      setResult(savedResult.data.data || response.data.result);
      setAttempt(null);
      setQuestions([]);
      setNotice("Your test was submitted successfully.");
    } catch (e) {
      setError(e.response?.data?.message || "Could not submit this test.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page tests-page">
      <section className="section page-header"><div className="container">
        <p className="eyebrow">MEMBER AREA</p>
        <h1>Online Yoga Tests</h1>
        <p>Start a published test, answer each question, and submit before the deadline. Your saved answers can be restored if you return to an in-progress test.</p>
        {!attempt && <Link className="member-back-link" to="/dashboard"><ArrowLeft size={16} aria-hidden="true" /> Back to my dashboard</Link>}
      </div></section>
      <section className="section"><div className="container">
        {error && <p className="error" role="alert">{error}</p>}
        {notice && <p className="success" role="status">{notice}</p>}
        {result && <section className={`test-result ${result.passed ? "passed" : "not-passed"}`} aria-label="Test result">
          {result.passed ? <CheckCircle2 size={24} aria-hidden="true" /> : <ClipboardCheck size={24} aria-hidden="true" />}
          <div><p className="eyebrow">TEST RESULT</p><h2>{result.passed ? "Well done — you passed" : "Test submitted"}</h2><p>Score: {result.score} · {result.passed ? "Pass" : "Not passed"}</p></div>
          <Link className="outline" to="/dashboard">Back to dashboard <ArrowRight size={15} aria-hidden="true" /></Link>
        </section>}
        {!attempt && loadingTests && <p className="content-state" role="status">Loading available tests...</p>}
        {!attempt && !loadingTests && tests.map(test => (
          <article className="test-card" key={test.id}>
            <div><h2>{test.name}</h2><p>{test.description}</p><span className="muted">{test.total_questions} questions · {test.duration_minutes} minutes</span></div>
            <button className="button" disabled={startingTest} onClick={() => startTest(test.id)}>{startingTest ? "Opening..." : "Start or resume test"}</button>
          </article>
        ))}
        {!attempt && !loadingTests && !tests.length && !error && <p className="content-state">No tests are currently available.</p>}
        {attempt && <div className="test-attempt">
          <h2>Test in progress</h2>
          <p>Deadline: {new Date(attempt.deadline_at).toLocaleString()}</p>
          {savingAnswers > 0 && <p className="content-state" role="status">Saving your answer...</p>}
          {questions.map((question, index) => (
            <fieldset className="test-question" key={question.id}>
              <legend>{index + 1}. {question.question_text}</legend>
              {["a", "b", "c", "d"].map(letter => {
                const text = question[`option_${letter}`];
                return text ? <label className="test-option" key={letter}>
                  <input type="radio" name={`question-${question.id}`} checked={answers[question.id] === letter.toUpperCase()} disabled={busy || savingAnswers > 0}
                    onChange={() => chooseAnswer(question.id, letter.toUpperCase())} />
                  {text}
                </label> : null;
              })}
            </fieldset>
          ))}
          <button className="button" disabled={busy || savingAnswers > 0} onClick={submitTest}>
            {savingAnswers > 0 ? "Saving answers..." : busy ? "Submitting…" : "Submit test"}
          </button>
        </div>}
      </div></section>
    </main>
  );
}
