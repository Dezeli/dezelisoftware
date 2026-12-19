import React, { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import RequireAuth from './components/RequireAuth'
import { AuthProvider } from './context/AuthContext'

const Home = lazy(() => import('./pages/Home'))
const ProjectList = lazy(() => import('./pages/ProjectList'))
const ProjectDetail = lazy(() => import('./pages/ProjectDetail'))
const PostList = lazy(() => import('./pages/PostList'))
const PostDetail = lazy(() => import('./pages/PostDetail'))
const Login = lazy(() => import('./pages/Login'))
const DiaryList = lazy(() => import('./pages/DiaryList'))
const DiaryDetail = lazy(() => import('./pages/DiaryDetail'))
const Editor = lazy(() => import('./pages/Editor'))
const ProfileEditor = lazy(() => import('./pages/ProfileEditor'))
const ProjectEditor = lazy(() => import('./pages/ProjectEditor'))

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    <Route path="/" element={<Layout />}>
                        <Route index element={<Home />} />
                        <Route path="projects" element={<ProjectList />} />
                        <Route path="projects/:id" element={<ProjectDetail />} />
                        <Route path="posts" element={<PostList />} />
                        <Route path="posts/:id" element={<PostDetail />} />
                        <Route path="login" element={<Login />} />
                        <Route element={<RequireAuth />}>
                            <Route path="profile/edit" element={<ProfileEditor />} />
                        <Route path="projects/write" element={<ProjectEditor />} />
                        <Route path="projects/:id/edit" element={<ProjectEditor />} />
                        <Route path="posts/write" element={<Editor kind="post" />} />
                            <Route path="posts/:id/edit" element={<Editor kind="post" />} />
                            <Route path="diary" element={<DiaryList />} />
                            <Route path="diary/write" element={<Editor kind="diary" />} />
                            <Route path="diary/:id" element={<DiaryDetail />} />
                            <Route path="diary/:id/edit" element={<Editor kind="diary" />} />
                        </Route>
                    </Route>
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    )
}

export default App