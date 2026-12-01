import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, MessageSquare, Send, Trash2, X, LifeBuoy } from "lucide-react";
import { getAdminIdentity } from "../store/authStore.js";
import { confirmAction } from "../store/confirmStore.js";
import { showToast } from "../store/toastStore.js";
import { useSupportStore } from "../store/supportStore";
import Dropdown from "../components/Dropdown.jsx";
import Pagination from "../components/Pagination.jsx";
import PageHero from "../components/PageHero.jsx";
import { perPageOptions, supportStatusOptions } from "../config/options.js";

const statusTone = (status) => {
  if (status === "Active") return "bg-blue-bg text-blue-text border-blue-bg";
  if (status === "Approved") return "bg-green-bg text-green-text border-green-bg";
  if (status === "Rejected" || status === "Rejection") {
    return "bg-red-bg text-red-text border-red-bg";
  }
  if (status === "Pending") return "bg-amber-bg text-amber-text border-amber-bg";
  return "bg-input text-ink-soft border-line";
};

const StatusSelect = ({ value, onChange }) => (
  <select
    value={value}
    onChange={(event) => onChange(event.target.value)}
    aria-label="Ticket status"
    className={`h-9 cursor-pointer rounded-lg border px-2.5 text-[12.5px] font-semibold outline-none transition focus:ring-2 focus:ring-brand/20 ${statusTone(
      value
    )}`}
  >
    {supportStatusOptions.map((option) => (
      <option key={option} value={option}>
        {option}
      </option>
    ))}
  </select>
);

const InfoBlock = ({ title, rows }) => (
  <div className="rounded-xl border border-line p-4">
    <p className="text-[15px] font-bold text-ink">{title}</p>
    <dl className="mt-2 space-y-1.5 text-[13.5px] text-ink-soft">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-4">
          <dt>{label}</dt>
          <dd className="truncate text-right font-medium text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  </div>
);

function DetailsModal({ ticket, onClose, onComplete }) {
  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <div className="w-full max-w-[520px] animate-pop overflow-hidden rounded-2xl bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-line bg-input px-5 py-4">
          <h3 className="text-lg font-bold text-ink">Support Ticket Details</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-3 px-5 py-5">
          <InfoBlock
            title="Customer Details"
            rows={[
              ["Name :", ticket.customer],
              ["Email :", ticket.customerEmail],
              ["PhoneNumber :", ticket.customerPhone],
            ]}
          />
          <InfoBlock
            title="Employee Details"
            rows={[
              ["Name :", ticket.employee],
              ["Email :", ticket.employeeEmail],
              ["PhoneNumber :", ticket.employeePhone],
            ]}
          />

          <div className="rounded-xl bg-input p-4">
            <div className="flex items-start justify-between gap-3">
              <p className="text-[13.5px] font-semibold text-ink">{ticket.issue}</p>
              <span
                className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${statusTone(
                  ticket.status
                )}`}
              >
                {ticket.status}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-line px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl bg-input px-5 text-sm font-semibold text-ink transition hover:bg-line"
          >
            Close
          </button>
          <button
            type="button"
            onClick={onComplete}
            className="h-11 rounded-xl bg-brand px-6 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
          >
            Complete
          </button>
        </div>
      </div>
    </div>
  );
}

function ChatModal({ ticket, onClose, onSend }) {
  const [text, setText] = useState("");

  const submit = (event) => {
    event.preventDefault();
    onSend(text);
    setText("");
  };

  return (
    <div className="fixed inset-0 z-50 grid animate-fade-in place-items-center overflow-y-auto bg-black/45 p-4">
      <div className="flex h-[540px] w-full max-w-[520px] animate-pop flex-col overflow-hidden rounded-2xl bg-surface shadow-2xl">
        <div className="flex items-center gap-3 border-b border-line bg-input px-5 py-4">
          <span className="grid size-10 place-items-center rounded-full bg-brand-soft text-brand">
            <MessageSquare size={18} />
          </span>
          <div>
            <p className="text-[15px] font-bold text-ink">{ticket.customer}</p>
            <p className="text-[12px] text-ink-muted">{ticket.customerPhone}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="ml-auto grid size-8 place-items-center rounded-lg text-ink-soft transition hover:bg-hover hover:text-ink"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {ticket.messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.from === "agent" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                  message.from === "agent"
                    ? "bg-brand text-white"
                    : "bg-input text-ink"
                }`}
              >
                <p>{message.text}</p>
                <p
                  className={`mt-1 text-[10.5px] ${
                    message.from === "agent" ? "text-white/70" : "text-ink-muted"
                  }`}
                >
                  {message.time}
                </p>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={submit} className="flex items-center gap-2 border-t border-line p-3">
          <input
            type="text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Type a message…"
            className="h-11 flex-1 rounded-xl border border-line bg-surface px-4 text-sm text-ink outline-none transition focus:border-brand"
          />
          <button
            type="submit"
            aria-label="Send message"
            className="grid size-11 place-items-center rounded-xl bg-brand text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
          >
            <Send size={17} />
          </button>
        </form>
      </div>
    </div>
  );
}

export default function SupportTicket() {
  const { tickets, acceptTicket, setTicketStatus, removeTicket, sendMessage } = useSupportStore();

  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);

  const totalPages = Math.max(1, Math.ceil(tickets.length / perPage));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = tickets.slice((currentPage - 1) * perPage, (currentPage - 1) * perPage + perPage);

  const activeTicket = modal ? tickets.find((ticket) => ticket.id === modal.ticketId) : null;

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6 lg:p-7">
      <PageHero title="Support Ticket" icon={LifeBuoy} />

      <section className="animate-rise rounded-[20px] bg-surface p-4 shadow-[0_10px_26px_-22px_rgba(20,22,28,0.5)] ring-1 ring-line/70 transition-colors duration-300 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
            <span className="rounded-xl bg-input px-3.5 py-2 text-[13px] font-semibold text-ink-soft">
              {tickets.length} Tickets
            </span>
            <Dropdown
              value={perPage}
              options={perPageOptions}
              onChange={(value) => {
                setPerPage(Number(value));
                setPage(1);
              }}
              className="w-[96px] sm:w-[104px]"
            />
          </div>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[1080px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {["Ticket Id", "User Name", "Employee Name", "Type", "Issue", "Date", "Status", "Action"].map(
                  (label) => (
                    <th
                      key={label}
                      className="whitespace-nowrap bg-table-head px-4 py-3 text-left font-semibold text-ink first:rounded-l-[10px] last:rounded-r-[10px]"
                    >
                      {label}
                    </th>
                  )
                )}
              </tr>
            </thead>

            <tbody>
              {visibleRows.map((ticket) => (
                <tr key={ticket.id} className="transition hover:bg-hover">
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 font-semibold text-ink">
                    {ticket.code}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {ticket.customer}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {ticket.employee}
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink">
                    {ticket.type}
                  </td>
                  <td className="max-w-[300px] border-b border-line-soft px-4 py-3 text-ink">
                    <p className="line-clamp-2">{ticket.issue}</p>
                  </td>
                  <td className="whitespace-nowrap border-b border-line-soft px-4 py-3 text-ink-soft">
                    {ticket.date}
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    <StatusSelect
                      value={ticket.status}
                      onChange={(status) => {
                        if (!setTicketStatus(ticket.id, status)) {
                          showToast("Ticket status cannot move backwards.", "error");
                        }
                      }}
                    />
                  </td>
                  <td className="border-b border-line-soft px-4 py-3">
                    {ticket.status === "Pending" ? (
                      <button
                        type="button"
                        onClick={() => acceptTicket(ticket.id, getAdminIdentity())}
                        className="h-9 rounded-lg bg-brand px-4 text-[13px] font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-dark active:scale-95"
                      >
                        Accept
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setModal({ type: "details", ticketId: ticket.id })}
                          aria-label={`View ticket ${ticket.code}`}
                          className="grid size-9 place-items-center rounded-xl text-blue-text transition hover:bg-input active:scale-95"
                        >
                          <Eye size={18} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setModal({ type: "chat", ticketId: ticket.id })}
                          aria-label={`Message ${ticket.customer}`}
                          className="grid size-9 place-items-center rounded-xl text-green-text transition hover:bg-input active:scale-95"
                        >
                          <MessageSquare size={17} />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (await confirmAction("Delete this support ticket?")) {
                              removeTicket(ticket.id);
                            }
                          }}
                          aria-label={`Delete ticket ${ticket.code}`}
                          className="grid size-9 place-items-center rounded-xl text-brand transition hover:bg-brand-soft active:scale-95"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}

              {visibleRows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-ink-muted">
                    No support tickets found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
      </section>

      {modal?.type === "details" && activeTicket && (
        <DetailsModal
          ticket={activeTicket}
          onClose={() => setModal(null)}
          onComplete={() => {
            setTicketStatus(activeTicket.id, "Completed");
            setModal(null);
          }}
        />
      )}

      {modal?.type === "chat" && activeTicket && (
        <ChatModal
          ticket={activeTicket}
          onClose={() => setModal(null)}
          onSend={(text) => sendMessage(activeTicket.id, text)}
        />
      )}
    </div>
  );
}
