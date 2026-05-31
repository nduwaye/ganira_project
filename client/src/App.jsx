// App.jsx
import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import Home from "./pages/Home";      // <-- Shyiramo Home Page
import Register from "./pages/Register";
import Login from "./pages/Login";
import Chat from "./pages/Chat";

function App() {

  return (
    <BrowserRouter>
      <Routes>
        {/* Icyerekezo '/' kiganisha kuri Home Page (Landing) */}
        <Route
          path="/"
          element={<Home />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/chat"
          element={<Chat />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;