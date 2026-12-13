(() => {
  const $ = (id) => document.getElementById(id);
  const status = $("connection-status");
  const message = $("app-message");
  const form = $("login-form");
  const panel = $("admin-panel");
  let client = null;

  function say(text, kind = "") {
    message.textContent = text;
    message.className = `notice ${kind}`;
  }

  function setStatus(text, kind = "") {
    status.textContent = text;
    status.className = `notice ${kind}`;
  }

  function configured() {
    return window.ATLAS_SUPABASE_URL &&
      window.ATLAS_SUPABASE_ANON_KEY &&
      !window.ATLAS_SUPABASE_URL.includes("ضع رابط") &&
      !window.ATLAS_SUPABASE_ANON_KEY.includes("ضع مفتاح");
  }

  async function loadDashboard() {
    const { data: { user }, error: userError } = await client.auth.getUser();
    if (userError || !user) return showLogin();

    const { data: profile, error: profileError } = await client
      .from("profiles").select("full_name, role").eq("id", user.id).single();

    if (profileError || !profile) {
      await client.auth.signOut();
      showLogin();
      say("لم نعثر على الملف الشخصي لهذا الحساب. راجع إعدادات profiles.", "error");
      return;
    }
    if (profile.role !== "admin") {
      await client.auth.signOut();
      showLogin();
      say("هذه النسخة مخصصة لدخول المسؤول فقط. حسابك لا يحمل صلاحية admin.", "error");
      return;
    }

    form.hidden = true;
    panel.hidden = false;
    $("admin-name").textContent = `مرحبًا، ${profile.full_name || "مدير الفريق"}`;

    const results = await Promise.all([
      client.from("athletes").select("id, full_name, level, sport, created_at").order("created_at", { ascending: false }).limit(8),
      client.from("subscriptions").select("id, status"),
      client.from("attendance").select("id"),
      client.from("announcements").select("id, title, created_at").order("created_at", { ascending: false }).limit(5)
    ]);

    const [athletes, subscriptions, attendance, announcements] = results;
    $("athlete-count").textContent = athletes.error ? "—" : (athletes.data?.length ?? 0);
    $("subscription-count").textContent = subscriptions.error ? "—" : (subscriptions.data?.length ?? 0);
    $("attendance-count").textContent = attendance.error ? "—" : (attendance.data?.length ?? 0);

    $("athlete-list").replaceChildren();
    if (athletes.error) {
      $("athlete-list").textContent = "تعذر تحميل اللاعبين: " + athletes.error.message;
    } else if (!athletes.data?.length) {
      $("athlete-list").textContent = "لا يوجد لاعبون مسجلون بعد.";
    } else {
      athletes.data.forEach((a) => {
        const item = document.createElement("div");
        item.className = "data-row";
        const name = document.createElement("strong");
        name.textContent = a.full_name || "بدون اسم";
        const detail = document.createElement("span");
        detail.textContent = [a.level, a.sport].filter(Boolean).join(" · ");
        item.append(name, detail);
        $("athlete-list").append(item);
      });
    }

    $("announcement-list").replaceChildren();
    if (announcements.error) {
      $("announcement-list").textContent = "تعذر تحميل الإعلانات: " + announcements.error.message;
    } else if (!announcements.data?.length) {
      $("announcement-list").textContent = "لا توجد إعلانات بعد.";
    } else {
      announcements.data.forEach((a) => {
        const item = document.createElement("div");
        item.className = "data-row";
        item.textContent = a.title || "إعلان بدون عنوان";
        $("announcement-list").append(item);
      });
    }
    say("تم تسجيل الدخول والاتصال بقاعدة البيانات بنجاح.", "success");
  }

  function showLogin() {
    panel.hidden = true;
    form.hidden = false;
  }

  async function start() {
    if (!window.supabase?.createClient) {
      setStatus("تعذر تحميل مكتبة Supabase. تحقق من اتصال الإنترنت.", "error");
      return;
    }
    if (!configured()) {
      setStatus("أضف رابط Supabase والمفتاح العام في ملف config.js ثم ارفع التعديلات إلى GitHub.", "warning");
      return;
    }
    client = window.supabase.createClient(window.ATLAS_SUPABASE_URL, window.ATLAS_SUPABASE_ANON_KEY);
    setStatus("تم إعداد الاتصال. يمكنك تجربة تسجيل دخول المسؤول.", "success");
    const { data: { session } } = await client.auth.getSession();
    if (session) await loadDashboard();
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!client) return say("أكمل إعداد config.js أولًا.", "error");
    say("جارٍ تسجيل الدخول…");
    const { error } = await client.auth.signInWithPassword({
      email: $("email").value.trim(),
      password: $("password").value
    });
    if (error) return say("تعذر تسجيل الدخول: " + error.message, "error");
    await loadDashboard();
  });

  $("logout-button").addEventListener("click", async () => {
    if (client) await client.auth.signOut();
    showLogin();
    say("تم تسجيل الخروج.");
  });

  start().catch((error) => setStatus("حدث خطأ: " + error.message, "error"));
})();
