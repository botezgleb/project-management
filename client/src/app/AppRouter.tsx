import { Routes, Route, Navigate } from "react-router-dom";
import { MainPage } from "@/features/home/MainPage";
import { Login } from "@/features/auth/Login";
import { Register } from "@/features/auth/Register";
import { Projects } from "@/features/projects/Projects";
import { About } from "@/features/home/About";
import { ProtectedRoute } from "@/features/auth/ProtectedRoute";
import { PublicRoute } from "@/features/auth/PublicRoutes";
import ProjectBoard from "@/features/board/pages/ProjectBoard";
import { Profile } from "@/features/profile/Profile";
import { UserProfile } from "@/features/profile/UserProfile";
import { ProjectStats } from "@/features/stats/ProjectStats";
import { ProjectDependencies } from "@/features/board/pages/ProjectDependencies";
import { MyTasks } from "@/features/myTasks/MyTasks";
import { Colleagues } from "@/features/friends/Colleagues";

export const AppRouter = () => {
  return (
    <Routes>
      <Route path="/" element={<MainPage />} />
      <Route 
        path="/login" 
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        } 
      />
      <Route 
        path="/register" 
        element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        } 
      />
      <Route 
        path="/about"
        element={
          <About />
        }
      />
      <Route
        path="/projects"
        element={
          <ProtectedRoute>
            <Projects />
          </ProtectedRoute>
        }
      />
      <Route 
        path="/projects/:projectId"
        element={
          <ProtectedRoute>
            <ProjectBoard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/projects/:projectId/stats"
        element={
          <ProtectedRoute>
            <ProjectStats />
          </ProtectedRoute>
        }
      />
      <Route
        path="/projects/:projectId/dependencies"
        element={
          <ProtectedRoute>
            <ProjectDependencies />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-tasks"
        element={
          <ProtectedRoute>
            <MyTasks />
          </ProtectedRoute>
        }
      />
      <Route
        path="/users/:userId"
        element={
          <ProtectedRoute>
            <UserProfile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/colleagues"
        element={
          <ProtectedRoute>
            <Colleagues />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
};
