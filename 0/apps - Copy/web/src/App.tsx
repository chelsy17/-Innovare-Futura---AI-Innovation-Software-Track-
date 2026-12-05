import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './app/AppShell';
import { ToastProvider } from './app/ToastContext';
import { RequireAuth } from './app/RequireAuth';
import { StationCheck } from './pages/StationCheck/StationCheck';
import { Login, Signup, Verify } from './pages/Auth/Auth';
import { Onboarding } from './pages/Onboarding/Onboarding';
import { Feed } from './pages/Feed/Feed';
import { PostDetail } from './pages/Feed/PostDetail';
import { Profile } from './pages/Profile/Profile';
import { Settings } from './pages/Settings/Settings';
import { BadgeDetail } from './pages/Badges/BadgeDetail';
import { Spaces } from './pages/Spaces/Spaces';
import { SpaceDetail } from './pages/Spaces/SpaceDetail';
import { CreateSpace } from './pages/Spaces/CreateSpace';
import { SpaceMembers } from './pages/Spaces/SpaceMembers';
import { Events } from './pages/Events/Events';
import { EventDetail } from './pages/Events/EventDetail';
import { CreateEvent } from './pages/Events/CreateEvent';
import { OrganizerCheckin } from './pages/Events/OrganizerCheckin';
import { Campuses, CampusHub } from './pages/Campuses/Campuses';
import { Meet, CardDeck, Connections, ConnectLanding } from './pages/Meet/Meet';
import { Launchpad } from './pages/Launchpad/Launchpad';
import { Admin } from './pages/Admin/Admin';
import { Notifications } from './pages/Notifications/Notifications';
import { Search } from './pages/Search/Search';

export function App() {
  return (
    <ToastProvider>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/verify" element={<Verify />} />
          <Route path="/station" element={<StationCheck />} />
          <Route path="/checkin/:eventId" element={<StationCheck />} />
          <Route path="/campuses" element={<Campuses />} />
          <Route path="/campus/:code" element={<CampusHub />} />

          <Route element={<RequireAuth />}>
            <Route path="/" element={<Feed />} />
            <Route path="/welcome" element={<Onboarding />} />
            <Route path="/posts/:id" element={<PostDetail />} />
            <Route path="/u/:username" element={<Profile />} />
            <Route path="/u/:username/card" element={<ConnectLanding />} />
            <Route path="/connect/:username" element={<ConnectLanding />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/me/badges" element={<Settings />} />
            <Route path="/badges/:id" element={<BadgeDetail />} />
            <Route path="/meet" element={<Meet />} />
            <Route path="/deck" element={<CardDeck />} />
            <Route path="/connections" element={<Connections />} />
            <Route path="/spaces" element={<Spaces />} />
            <Route path="/spaces/new" element={<CreateSpace />} />
            <Route path="/s/:slug" element={<SpaceDetail />} />
            <Route path="/s/:slug/members" element={<SpaceMembers />} />
            <Route path="/s/:slug/events/new" element={<CreateEvent />} />
            <Route path="/events" element={<Events />} />
            <Route path="/events/:id" element={<EventDetail />} />
            <Route path="/events/:id/checkin" element={<OrganizerCheckin />} />
            <Route path="/launchpad" element={<Launchpad />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/search" element={<Search />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </ToastProvider>
  );
}
