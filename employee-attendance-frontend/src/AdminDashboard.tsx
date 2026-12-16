import { useEffect, useState } from "react";
import api from "./services/api";

interface Attendance {
  id: string;
  attendanceDate: string;
  attendanceType: "CHECK_IN" | "CHECK_OUT";
  submittedAt: string;
  photoPath: string;
  employee: {
    id: string;
    employeeCode: string;
    name: string;
    department: string;
    position: string;
  };
}

interface AdminDashboardProps {
  onLogout: () => void;
}

function AdminDashboard({ onLogout }: AdminDashboardProps) {
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [date, setDate] = useState(() => {
    const today = new Date();

    return [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0"),
    ].join("-");
  });

  const [employeeCode, setEmployeeCode] = useState("");
  const [attendanceType, setAttendanceType] = useState("");

  const fetchAttendances = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/attendances", {
        params: {
          date,
          employeeCode: employeeCode || undefined,
          attendanceType: attendanceType || undefined,
        },
      });

      setAttendances(response.data);
    } catch (err) {
      console.error(err);
      setError("Failed to load attendance records");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendances();
  }, [date, attendanceType]);

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    fetchAttendances();
  };

  return (
    <div className="app">
      <header className="header">
        <h1>Employee Attendance</h1>
        <span>HR Management Portal</span>
        <button onClick={onLogout}>Logout</button>
      </header>

      <main className="admin-dashboard">
        
        <section className="welcome">
          <h2>Attendance Management</h2>
          <p>Monitor employee attendance records.</p>
        </section>

        <section className="card">
          <h3>Attendance Records</h3>

          <form onSubmit={handleSearch}>
            <label htmlFor="date">Attendance Date</label>
            <input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />

            <label htmlFor="employeeCode">Employee Code</label>
            <input
              id="employeeCode"
              type="text"
              placeholder="Search employee code"
              value={employeeCode}
              onChange={(e) => setEmployeeCode(e.target.value)}
            />

            <label htmlFor="attendanceType">Attendance Type</label>
            <select
              id="attendanceType"
              value={attendanceType}
              onChange={(e) => setAttendanceType(e.target.value)}
            >
              <option value="">All types</option>
              <option value="CHECK_IN">Check-in</option>
              <option value="CHECK_OUT">Check-out</option>
            </select>

            <button type="submit">Search</button>
          </form>
        </section>

        <section className="card">
          <h3>Attendance Results</h3>

          {loading ? (
            <p>Loading attendance records...</p>
          ) : error ? (
            <p className="error">{error}</p>
          ) : attendances.length === 0 ? (
            <p>No attendance records found.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th>Employee Code</th>
                    <th>Name</th>
                    <th>Department</th>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Time</th>
                  </tr>
                </thead>

                <tbody>
                  {attendances.map((attendance) => (
                    <tr key={attendance.id}>
                      <td>{attendance.employee.employeeCode}</td>
                      <td>{attendance.employee.name}</td>
                      <td>{attendance.employee.department || "-"}</td>
                      <td>{attendance.attendanceDate}</td>
                      <td>
                        {attendance.attendanceType === "CHECK_IN"
                          ? "Check-in"
                          : "Check-out"}
                      </td>
                      <td>
                        {new Date(attendance.submittedAt).toLocaleTimeString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;
