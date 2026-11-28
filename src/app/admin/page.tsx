export default function AdminPage() {
  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-bold">Админка</h1>
      <p className="max-w-2xl text-slate-300">
        Вы вошли через HTTP Basic Auth (логин и пароль из <code>.env</code>). Здесь
        будут управление турнирами, командами и матчами.
      </p>
      <div className="rounded-xl border border-white/10 bg-[#0f1420] p-5 text-sm text-slate-400">
        Этап 1: доступ только по общему логину/паролю, без регистрации и ролей.
      </div>
    </section>
  );
}
