import React, { useState, useEffect } from "react";
import { Users, Settings, Plus, Play, Trash2, Globe, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

function App() {
  const [activeTab, setActiveTab] = useState("accounts");
  const [accounts, setAccounts] = useState([]);
  const [proxies, setProxies] = useState([]);
  const [showAddAccModal, setShowAddAccModal] = useState(false);
  const [showAddProxyModal, setShowAddProxyModal] = useState(false);

  // Search state
  const [searchTerm, setSearchTerm] = useState("");

  // System status
  const [systemStatus, setSystemStatus] = useState(null);

  // Bulk inputs
  const [bulkAccInput, setBulkAccInput] = useState("");
  const [bulkProxyInput, setBulkProxyInput] = useState("");

  const fetchData = async () => {
    const accs = await window.electron.ipcRenderer.invoke("accounts:get");
    const pxs = await window.electron.ipcRenderer.invoke("proxies:get");
    setAccounts(accs);
    setProxies(pxs);
  };

  useEffect(() => {
    fetchData();

    // Browser check
    window.electron.ipcRenderer.invoke("browser:check");

    // Listeners
    window.electron.ipcRenderer.on("browser:installing", (event, msg) =>
      setSystemStatus({ type: "info", msg }),
    );
    window.electron.ipcRenderer.on("browser:ready", () =>
      setSystemStatus(null),
    );
    window.electron.ipcRenderer.on("browser:error", (event, msg) =>
      setSystemStatus({ type: "error", msg }),
    );

    window.electron.ipcRenderer.on("update:available", (event, info) => {
      setSystemStatus({
        type: "info",
        msg: `Có bản cập nhật mới v${info.version}. Đang tải...`,
      });
    });
    window.electron.ipcRenderer.on("update:progress", (event, progress) => {
      setSystemStatus({
        type: "info",
        msg: `Đang tải bản cập nhật: ${Math.round(progress.percent)}%`,
      });
    });
    window.electron.ipcRenderer.on("update:downloaded", () => {
      setSystemStatus({
        type: "success",
        msg: "Bản cập nhật đã sẵn sàng. App sẽ khởi động lại...",
      });
    });
  }, []);

  // --- ACCOUNTS LOGIC ---
  const handleBulkAddAcc = async () => {
    const lines = bulkAccInput.split("\n").filter((l) => l.trim() !== "");
    const parsed = lines
      .map((line) => {
        const parts = line.split("|");
        return {
          email: parts[0]?.trim(),
          password: parts[1]?.trim() || "",
          recoveryEmail: parts[2]?.trim() || "",
          note: parts[3]?.trim() || "",
        };
      })
      .filter((a) => a.email);

    await window.electron.ipcRenderer.invoke("accounts:add-bulk", parsed);
    setBulkAccInput("");
    setShowAddAccModal(false);
    fetchData();
  };

  const handleDeleteAcc = async (id) => {
    if (confirm("Xóa tài khoản này?")) {
      await window.electron.ipcRenderer.invoke("accounts:delete", id);
      fetchData();
    }
  };

  const handleUpdateProxy = async (accountId, proxyId) => {
    await window.electron.ipcRenderer.invoke("accounts:update-proxy", {
      accountId,
      proxyId: proxyId === "" ? null : parseInt(proxyId),
    });
    fetchData();
  };

  // --- PROXY LOGIC ---
  const handleBulkAddProxy = async () => {
    const lines = bulkProxyInput.split("\n").filter((l) => l.trim() !== "");
    const parsed = lines
      .map((line) => {
        const parts = line.split(":");
        return {
          host: parts[0]?.trim(),
          port: parts[1]?.trim(),
          username: parts[2]?.trim() || "",
          password: parts[3]?.trim() || "",
          type: "http",
        };
      })
      .filter((p) => p.host && p.port);

    await window.electron.ipcRenderer.invoke("proxies:add-bulk", parsed);
    setBulkProxyInput("");
    setShowAddProxyModal(false);
    fetchData();
  };

  const handleDeleteProxy = async (id) => {
    if (confirm("Xóa Proxy này?")) {
      await window.electron.ipcRenderer.invoke("proxies:delete", id);
      fetchData();
    }
  };

  // --- LAUNCH LOGIC ---
  const handleLaunch = async (accId) => {
    await window.electron.ipcRenderer.invoke("accounts:launch", accId);
  };

  // Calculate used proxies across all accounts
  const usedProxyIds = accounts
    .map((a) => a.proxy_id)
    .filter((id) => id !== null);

  // Filtered accounts
  const filteredAccounts = accounts.filter((acc) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      acc.email?.toLowerCase().includes(searchLower) ||
      acc.note?.toLowerCase().includes(searchLower)
    );
  });

  return (
    <div className="app-container">
      {/* Sidebar */}
      <div className="sidebar">
        <div className="logo">P-PROFILE</div>
        <div className="nav-items" style={{ marginTop: "20px" }}>
          <div
            className={`nav-item ${activeTab === "accounts" ? "active" : ""}`}
            onClick={() => setActiveTab("accounts")}
          >
            <Users size={18} />
            <span>Tài khoản ({accounts.length})</span>
          </div>
          <div
            className={`nav-item ${activeTab === "proxies" ? "active" : ""}`}
            onClick={() => setActiveTab("proxies")}
          >
            <Globe size={18} />
            <span>Quản lý Proxy ({proxies.length})</span>
          </div>
          <div
            className={`nav-item ${activeTab === "settings" ? "active" : ""}`}
            onClick={() => setActiveTab("settings")}
          >
            <Settings size={18} />
            <span>Cài đặt</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        {systemStatus && (
          <div
            style={{
              background:
                systemStatus.type === "error"
                  ? "var(--danger)"
                  : systemStatus.type === "success"
                    ? "var(--success)"
                    : "var(--accent-primary)",
              color: "white",
              padding: "8px 24px",
              fontSize: "0.8rem",
              textAlign: "center",
              fontWeight: "600",
            }}
          >
            {systemStatus.msg}
          </div>
        )}
        <header className="header">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "20px",
              flex: 1,
            }}
          >
            <h2 style={{ fontSize: "1.25rem", whiteSpace: "nowrap" }}>
              {activeTab === "accounts"
                ? "Danh sách tài khoản"
                : activeTab === "proxies"
                  ? "Danh sách Proxy"
                  : "Cấu hình"}
            </h2>

            {activeTab === "accounts" && (
              <div style={{ position: "relative", flex: "0 1 300px" }}>
                <input
                  type="text"
                  placeholder="Tìm theo Email hoặc Ghi chú..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "4px",
                    background: "var(--bg-primary)",
                    border: "1px solid var(--border-color)",
                    color: "white",
                    fontSize: "0.85rem",
                    outline: "none",
                  }}
                />
              </div>
            )}
          </div>

          <div className="header-actions">
            {activeTab === "accounts" && (
              <button
                className="btn btn-primary"
                onClick={() => setShowAddAccModal(true)}
              >
                <Plus size={18} /> Thêm tài khoản hàng loạt
              </button>
            )}
            {activeTab === "proxies" && (
              <button
                className="btn btn-primary"
                onClick={() => setShowAddProxyModal(true)}
              >
                <Plus size={18} /> Thêm Proxy hàng loạt
              </button>
            )}
          </div>
        </header>

        <main className="content-area">
          {/* Accounts List */}
          {activeTab === "accounts" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="card"
              style={{ padding: "0" }}
            >
              <table className="account-table">
                <thead>
                  <tr>
                    <th>Email</th>
                    <th>Email khôi phục</th>
                    <th>Ghi chú</th>
                    <th>Proxy</th>
                    <th style={{ textAlign: "right" }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAccounts.map((acc) => (
                    <tr key={acc.id}>
                      <td
                        style={{
                          fontWeight: "600",
                          color: "var(--accent-primary)",
                        }}
                      >
                        {acc.email}
                      </td>
                      <td style={{ color: "var(--text-secondary)" }}>
                        {acc.recovery_email || "---"}
                      </td>
                      <td style={{ fontSize: "0.75rem" }}>{acc.note}</td>
                      <td>
                        <select
                          className="proxy-select"
                          value={acc.proxy_id || ""}
                          onChange={(e) =>
                            handleUpdateProxy(acc.id, e.target.value)
                          }
                          style={{
                            background: "var(--bg-primary)",
                            border: "1px solid var(--border-color)",
                            color: "white",
                            padding: "4px 8px",
                            borderRadius: "4px",
                            fontSize: "0.8rem",
                            outline: "none",
                          }}
                        >
                          <option value="">-- Không dùng Proxy --</option>
                          {proxies.map((px) => {
                            const isUsedByOther =
                              usedProxyIds.includes(px.id) &&
                              acc.proxy_id !== px.id;
                            return (
                              <option key={px.id} value={px.id}>
                                {px.host}:{px.port}{" "}
                                {isUsedByOther ? "[ĐÃ DÙNG]" : ""}
                              </option>
                            );
                          })}
                        </select>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                            justifyContent: "flex-end",
                          }}
                        >
                          <button
                            className="btn btn-outline"
                            style={{ color: "var(--success)" }}
                            onClick={() => handleLaunch(acc.id)}
                            title="Khởi chạy Profile"
                          >
                            <Play size={14} fill="currentColor" />
                          </button>
                          <button
                            className="btn btn-outline"
                            onClick={() => handleDeleteAcc(acc.id)}
                            style={{ color: "var(--danger)" }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {accounts.length === 0 && (
                <div
                  style={{
                    padding: "40px",
                    textAlign: "center",
                    color: "var(--text-secondary)",
                  }}
                >
                  Hãy bấm "Thêm tài khoản hàng loạt" để bắt đầu.
                </div>
              )}
            </motion.div>
          )}

          {/* Proxies List */}
          {activeTab === "proxies" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="card"
              style={{ padding: "0" }}
            >
              <table className="account-table">
                <thead>
                  <tr>
                    <th>Host</th>
                    <th>Port</th>
                    <th>User:Pass</th>
                    <th>Loại</th>
                    <th style={{ textAlign: "right" }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {proxies.map((px) => (
                    <tr key={px.id}>
                      <td style={{ fontWeight: "500" }}>{px.host}</td>
                      <td>{px.port}</td>
                      <td
                        style={{
                          color: "var(--text-secondary)",
                          fontFamily: "monospace",
                        }}
                      >
                        {px.username ? `${px.username}:${px.password}` : "---"}
                      </td>
                      <td>
                        <span
                          className="status-badge"
                          style={{
                            background: "rgba(59, 130, 246, 0.1)",
                            color: "var(--accent-primary)",
                          }}
                        >
                          {px.type.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <button
                          className="btn btn-outline"
                          onClick={() => handleDeleteProxy(px.id)}
                          style={{ color: "var(--danger)" }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {proxies.length === 0 && (
                <div
                  style={{
                    padding: "40px",
                    textAlign: "center",
                    color: "var(--text-secondary)",
                  }}
                >
                  Hãy bấm "Thêm Proxy hàng loạt" để sử dụng.
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "settings" && (
            <div className="card">
              <h3>Cấu hình hệ thống</h3>
              <div
                style={{ marginTop: "20px", color: "var(--text-secondary)" }}
              >
                Phiên bản G-Manager Pro v2.1.0
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modal Add Accounts */}
      <AnimatePresence>
        {showAddAccModal && (
          <div className="modal-overlay">
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="card"
              style={{ width: "600px" }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: "15px",
                }}
              >
                <h3>Thêm tài khoản hàng loạt</h3>
                <X
                  className="close-icon"
                  onClick={() => setShowAddAccModal(false)}
                />
              </div>
              <p
                style={{
                  fontSize: "0.8rem",
                  color: "var(--text-secondary)",
                  marginBottom: "10px",
                }}
              >
                Định dạng: Email|Pass|RecoveryEmail|GhiChu (Mỗi tài khoản 1
                dòng)
              </p>
              <textarea
                className="bulk-textarea"
                rows="10"
                placeholder="email@gmail.com|password123|recovery@gmail.com|Acc so 1"
                value={bulkAccInput}
                onChange={(e) => setBulkAccInput(e.target.value)}
                style={{
                  width: "100%",
                  background: "var(--bg-primary)",
                  border: "1px solid var(--border-color)",
                  color: "white",
                  padding: "10px",
                  outline: "none",
                }}
              />
              <div style={{ marginTop: "15px", display: "flex", gap: "10px" }}>
                <button
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  onClick={handleBulkAddAcc}
                >
                  Xác nhận thêm
                </button>
                <button
                  className="btn btn-outline"
                  style={{ flex: 1 }}
                  onClick={() => setShowAddAccModal(false)}
                >
                  Hủy
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal Add Proxies */}
      <AnimatePresence>
        {showAddProxyModal && (
          <div className="modal-overlay">
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="card"
              style={{ width: "600px" }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: "15px",
                }}
              >
                <h3>Thêm Proxy hàng loạt</h3>
                <X
                  className="close-icon"
                  onClick={() => setShowAddProxyModal(false)}
                />
              </div>
              <p
                style={{
                  fontSize: "0.8rem",
                  color: "var(--text-secondary)",
                  marginBottom: "10px",
                }}
              >
                Định dạng: Host:Port hoặc Host:Port:User:Pass (Mỗi Proxy 1 dòng)
              </p>
              <textarea
                className="bulk-textarea"
                rows="10"
                placeholder="1.2.3.4:8080 or 1.2.3.4:8080:user:pass"
                value={bulkProxyInput}
                onChange={(e) => setBulkProxyInput(e.target.value)}
                style={{
                  width: "100%",
                  background: "var(--bg-primary)",
                  border: "1px solid var(--border-color)",
                  color: "white",
                  padding: "10px",
                  outline: "none",
                }}
              />
              <div style={{ marginTop: "15px", display: "flex", gap: "10px" }}>
                <button
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  onClick={handleBulkAddProxy}
                >
                  Xác nhận thêm
                </button>
                <button
                  className="btn btn-outline"
                  style={{ flex: 1 }}
                  onClick={() => setShowAddProxyModal(false)}
                >
                  Hủy
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style>{`
        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.8);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }
        .close-icon {
          cursor: pointer;
          color: var(--text-secondary);
          transition: color 0.2s;
        }
        .close-icon:hover {
          color: white;
        }
        .bulk-textarea {
          resize: none;
          border-radius: 4px;
        }
        select option {
          background: var(--bg-tertiary);
          color: white;
        }
        .proxy-select {
          cursor: pointer;
          transition: border-color 0.2s;
        }
        .proxy-select:hover {
          border-color: var(--accent-primary) !important;
        }
      `}</style>
    </div>
  );
}

export default App;
