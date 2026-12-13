import React, { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import Home from './pages/Home'
import { getCurrentUser } from './apis/user.api'
import Scorer from './pages/Scorer'
import { getResume } from './apis/resume.api'
import { useDispatch } from 'react-redux'
import { setResume } from './redux/resumeSlice'
import ResumeBuilder from './pages/ResumeBuilder'
import InterviewPage from './pages/InterviewPage'
import InterviewReport from './pages/InterviewReport'
import InterviewStart from './pages/InterviewStart'
import Roadmap from './pages/Roadmap'
import Billing from './pages/Billing'

function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const dispatch = useDispatch()

  useEffect(() => {
    const getUser = async () => {
      try {
        const data = await getCurrentUser();
        // console.log("Current user:", data);
        setUser(data?.user ?? null);
      } catch (error) {
        console.error("Get current user failed:", error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    getUser()

  }, [])

  useEffect(() => {
    if (loading || !user) {
      return;
    }

    const getResumeData = async () => {
      try {
        const result = await getResume();
        dispatch(setResume(result?.data));
      } catch (error) {
        console.error("Failed to fetch resume:", error);
      }
    };

    getResumeData();
  }, [dispatch, loading, user]);

  if (loading) {
    return (
      <div className='fixed top-0 left-0 w-full z-[9999]'>
        <div className='h-1 bg-black animate-pulse w-full' />
      </div>
    )
  }



  return (
    <>

      <Routes>
        <Route path='/' element={user ? (<Navigate to="/dashboard" replace />) : (<Home setUser={setUser} />)} />

        <Route path='/dashboard' element={user ? (<Dashboard user={user} setUser={setUser} />) : (<Navigate to="/" replace></Navigate>)} />

        <Route path='/Scorer' element={user ? (<Scorer user={user} setUser={setUser} />) : (<Navigate to="/" replace></Navigate>)} />

        <Route path='/resume' element={user ? (<ResumeBuilder user={user} setUser={setUser} />) : <Navigate to="/" replace />} />

        <Route path='/interview' element={user ? (<InterviewStart user={user} setUser={setUser} />) : <Navigate to="/" replace />} />

        <Route path='/interview/:id' element={user ? (<InterviewPage user={user} setUser={setUser} />) : <Navigate to="/" replace />} />

        <Route path='/interview/:id/report' element={user ? (<InterviewReport user={user} setUser={setUser} />) : <Navigate to="/" replace />} />

        <Route path='/roadmap' element={user ? (<Roadmap user={user} setUser={setUser} />) : <Navigate to="/" replace />} />
        <Route path='/billing' element={user ? (<Billing user={user} setUser={setUser} />) : <Navigate to="/" replace />} />

      </Routes>
    </>
  )
}

export default App
