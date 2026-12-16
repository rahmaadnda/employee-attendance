import { useEffect, useState } from "react";
import api from "./services/api";
import AdminDashboard from "./AdminDashboard";
import "./App.css";

interface Employee {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  role: "EMPLOYEE" | "ADMIN";
}

interface Attendance {
  id: string;
  attendanceDate: string;
  attendanceType: "CHECK_IN" | "CHECK_OUT";
  submittedAt: string;
  photoPath: string;
}

interface AuthSession {
  accessToken: string;
  employee: Employee;
}

function getTodayDate() {
  const today = new Date();

  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
}

function formatAttendanceTime(
  attendances: Attendance[],
  type: "CHECK_IN" | "CHECK_OUT",
) {
  const attendance = attendances.find((item) => item.attendanceType === type);

  if (!attendance) {
    return "Not yet";
  }

  return new Date(attendance.submittedAt).toLocaleTimeString("en-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function App() {
  const [auth, setAuth] = useState<AuthSession | null>(() => {
    const savedSession = localStorage.getItem("attendanceSession");

    if (!savedSession) {
      return null;
    }

    try {
      return JSON.parse(savedSession) as AuthSession;
    } catch {
      localStorage.removeItem("attendanceSession");
      return null;
    }
  });

  const [employeeCode, setEmployeeCode] = useState("");
  const [password, setPassword] = useState("");

  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [attendanceError, setAttendanceError] = useState("");

  const [attendanceType, setAttendanceType] = useState<
    "CHECK_IN" | "CHECK_OUT"
  >("CHECK_IN");

  const [photo, setPhoto] = useState<File | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");

  // restore authentication header
  useEffect(() => {
    if (auth?.accessToken) {
      api.defaults.headers.common.Authorization = `Bearer ${auth.accessToken}`;
    } else {
      delete api.defaults.headers.common.Authorization;
    }
  }, [auth]);

  // fetch attendances for employee
  useEffect(() => {
    if (!auth || auth.employee.role !== "EMPLOYEE") {
      setAttendances([]);
      return;
    }

    setAttendanceLoading(true);
    setAttendanceError("");

    api
      .get("/attendances", {
        params: {
          date: getTodayDate(),
        },
      })
      .then((response) => {
        setAttendances(response.data);
      })
      .catch((err) => {
        console.error(err);
        setAttendanceError("Failed to load attendance");
      })
      .finally(() => {
        setAttendanceLoading(false);
      });
  }, [auth]);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      setLoginLoading(true);
      setLoginError("");

      const response = await api.post("/auth/login", {
        employeeCode,
        password,
      });

      const session = response.data as AuthSession;

      api.defaults.headers.common.Authorization = `Bearer ${session.accessToken}`;

      localStorage.setItem("attendanceSession", JSON.stringify(session));

      setAuth(session);
      setPassword("");
    } catch (err) {
      console.error(err);
      setLoginError("Invalid employee code or password");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("attendanceSession");

    delete api.defaults.headers.common.Authorization;

    setAuth(null);
    setAttendances([]);
    setEmployeeCode("");
    setPassword("");
    setPhoto(null);
    setSubmitMessage("");
    setAttendanceError("");
  };

  const handleAttendanceSubmit = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();

    if (!photo) {
      setSubmitMessage("Please upload photo evidence");
      return;
    }

    try {
      setSubmitLoading(true);
      setSubmitMessage("");

      const formData = new FormData();

      formData.append("attendanceType", attendanceType);
      formData.append("photo", photo);

      await api.post("/attendances", formData);

      setSubmitMessage(
        `${attendanceType === "CHECK_IN" ? "Check-in" : "Check-out"} successful`,
      );

      setPhoto(null);

      const response = await api.get("/attendances", {
        params: {
          date: getTodayDate(),
        },
      });

      setAttendances(response.data);
    } catch (err: any) {
      console.error(err);

      const errorMessage = err.response?.data?.message;

      setSubmitMessage(
        Array.isArray(errorMessage)
          ? errorMessage.join(", ")
          : errorMessage || "Failed to submit attendance",
      );
    } finally {
      setSubmitLoading(false);
    }
  };

  // login page
  if (!auth) {
    return (
      <div className="app">
        <main className="dashboard">
          <section className="card">
            <h1>Employee Attendance</h1>
            <h2>Login</h2>

            <form onSubmit={handleLogin}>
              <label htmlFor="employeeCode">Employee Code</label>
              <input
                id="employeeCode"
                type="text"
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                required
              />

              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              {loginError && <p className="error">{loginError}</p>}

              <button type="submit" disabled={loginLoading}>
                {loginLoading ? "Logging in..." : "Login"}
              </button>
            </form>
          </section>
        </main>
      </div>
    );
  }

  // route admin to admin dashboard
  if (auth.employee.role === "ADMIN") {
    return <AdminDashboard onLogout={handleLogout} />;
  }

  // flag to check employee's check in / out status
  const hasCheckedIn = attendances.some(
    (attendance) => attendance.attendanceType === "CHECK_IN",
  );

  const hasCheckedOut = attendances.some(
    (attendance) => attendance.attendanceType === "CHECK_OUT",
  );

  return (
    <div className="app">
      <header className="header">
        <h1>Employee Attendance</h1>
        <span>{auth.employee.name}</span>
        <button onClick={handleLogout}>Logout</button>
      </header>

      <main className="dashboard">
        <section className="welcome">
          <h2>Welcome, {auth.employee.name}!</h2>
          <p>Employee Code: {auth.employee.employeeCode}</p>
        </section>

        <section className="card">
          <h3>Today's Attendance</h3>

          {attendanceLoading ? (
            <p>Loading attendance...</p>
          ) : attendanceError ? (
            <p className="error">{attendanceError}</p>
          ) : (
            <>
              <p>Check-in: {formatAttendanceTime(attendances, "CHECK_IN")}</p>
              <p>Check-out: {formatAttendanceTime(attendances, "CHECK_OUT")}</p>
            </>
          )}
        </section>

        <section className="card">
          <h3>Submit Attendance</h3>

          {hasCheckedIn && hasCheckedOut ? (
            <p>You have completed today's attendance.</p>
          ) : (
            <form onSubmit={handleAttendanceSubmit}>
              <label htmlFor="attendanceType">Attendance Type</label>

              <select
                id="attendanceType"
                value={attendanceType}
                onChange={(e) =>
                  setAttendanceType(e.target.value as "CHECK_IN" | "CHECK_OUT")
                }
              >
                <option value="CHECK_IN" disabled={hasCheckedIn}>
                  Check-in
                </option>
                <option
                  value="CHECK_OUT"
                  disabled={!hasCheckedIn || hasCheckedOut}
                >
                  Check-out
                </option>
              </select>

              <label htmlFor="photo">Photo Evidence</label>

              <input
                id="photo"
                type="file"
                accept="image/*"
                capture="user"
                onChange={(e) => setPhoto(e.target.files?.[0] || null)}
                required
              />

              {submitMessage && <p>{submitMessage}</p>}

              <button type="submit" disabled={submitLoading}>
                {submitLoading ? "Submitting..." : "Submit Attendance"}
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
