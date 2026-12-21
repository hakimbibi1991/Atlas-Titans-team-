
(() => {
  const $ = (id) => document.getElementById(id);
  const status = $("connection-status");
  if (status) status.textContent = "APP JS LOADED";
  const message = $("app-message");
  const form = $("login-form");
  const panel = $("admin-panel");
  const parentPanel = $("parent-panel");
  const athleteForm = $("athlete-form");
  const attendanceForm = $("attendance-form");
    const parentRequestForm = $("parent-request-form");
  const parentRequestMessage = $("parent-request-message");
const subscriptionCreateForm = $("subscription-create-form");
const subscriptionPaymentForm = $("subscription-payment-form");
const subscriptionAthlete = $("subscription-athlete");
const subscriptionMonth = $("subscription-month");
const subscriptionAmountDue = $("subscription-amount-due");
const paymentSubscription = $("payment-subscription");
const paymentAmount = $("payment-amount");
const paymentNotes = $("payment-notes");
const subscriptionList = $("subscription-list");
const subscriptionMessage = $("subscription-message");
const refreshSubscriptionsButton = $("refresh-subscriptions");
  let client = null;
  let athletesCache = [];

  function say(text, kind = "") {
    message.textContent = text;
    message.className = `notice ${kind}`;
  }

  function sayAthlete(text, kind = "") {
    $("athlete-message").textContent = text;
    $("athlete-message").className = `notice ${kind}`;
  }

  function sayAttendance(text, kind = "") {
    $("attendance-message").textContent = text;
    $("attendance-message").className = `notice ${kind}`;
  }

  function setStatus(text, kind = "") {
    status.textContent = text;
    status.className = `notice ${kind}`;
  }

  function configured() {
    return Boolean(
      window.ATLAS_SUPABASE_URL &&
      window.ATLAS_SUPABASE_ANON_KEY &&
      !window.ATLAS_SUPABASE_URL.includes("ضع رابط") &&
      !window.ATLAS_SUPABASE_ANON_KEY.includes("ضع مفتاح")
    );
  }

  function showLogin() {
  panel.hidden = true;
  parentPanel.hidden = true;
  form.hidden = false;
  }
async function logoutParent() {
  const { error } = await client.auth.signOut();

  if (error) {
  console.error(error);
  parentRequestMessage.textContent =
    "خطأ: " + error.message + " (Code: " + error.code + ")";
  return;
  }

  showLogin();
  say("تم تسجيل الخروج بنجاح.", "success");
}

const parentLogoutButton = $("parent-logout");

if (parentLogoutButton) {
  parentLogoutButton.addEventListener("click", logoutParent);
}
  function resetAthleteForm() {
  if (athleteForm) {
    athleteForm.reset();
  }

  const athleteIdInput = $("athlete-id");
  if (athleteIdInput) athleteIdInput.value = "";

  const guardianPhoneInput = $("athlete-guardian-phone");
  if (guardianPhoneInput) guardianPhoneInput.value = "";

  const saveButton = $("athlete-save");
  if (saveButton) saveButton.textContent = "حفظ اللاعب";

  const cancelButton = $("athlete-cancel");
  if (cancelButton) cancelButton.hidden = true;
  }

  function showError(prefix, error) {
    console.error(prefix, error);
    return `${prefix}: ${error?.message || "حدث خطأ غير معروف."}`;
  }

  function setTodayAsDefault() {
    const now = new Date();
    const localDate = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0")
    ].join("-");
    $("attendance-date").value = localDate;
  }

  function fillAttendanceAthletes() {
        const select = $("attendance-athlete");

    if (!select) {
      throw new Error("العنصر attendance-athlete غير موجود في الصفحة");
    }

    const previousValue = select.value;

    select.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "اختر لاعبًا";
    select.append(placeholder);

    athletesCache.forEach((athlete) => {
      const option = document.createElement("option");
      option.value = athlete.id;
      option.textContent = athlete.full_name || "بدون اسم";
      select.append(option);
    });

    if (athletesCache.some((athlete) => athlete.id === previousValue)) {
      select.value = previousValue;
    }
  }
  function saySubscription(text, kind = "") {
  if (!subscriptionMessage) return;

  subscriptionMessage.textContent = text;
  subscriptionMessage.className = "notice";

  if (kind) {
    subscriptionMessage.classList.add(kind);
  }
  }
function fillSubscriptionAthletes() {
  if (!subscriptionAthlete) return;

  const previousValue = subscriptionAthlete.value;
  subscriptionAthlete.replaceChildren();

  const firstOption = document.createElement("option");
  firstOption.value = "";
  firstOption.textContent = "اختر لاعبًا";
  subscriptionAthlete.append(firstOption);

  athletesCache.forEach((athlete) => {
    const option = document.createElement("option");
    option.value = athlete.id;
    option.textContent = athlete.full_name || "بدون اسم";
    subscriptionAthlete.append(option);
  });

  subscriptionAthlete.value = previousValue;
}
  async function loadSubscriptions() {
  if (!subscriptionList || !paymentSubscription) return;

  subscriptionList.textContent = "يتم تحميل الاشتراكات…";

  const { data, error } = await client
    .from("subscriptions")
    .select("id, athlete_id, subscription_month, amount_due, amount_paid, status")
    .order("subscription_month", { ascending: false });

  if (error) {
    subscriptionList.textContent = "تعذر تحميل الاشتراكات: " + error.message;
    saySubscription("تعذر تحميل الاشتراكات.", "error");
    return;
  }

  subscriptionList.replaceChildren();
  paymentSubscription.replaceChildren();

  const firstOption = document.createElement("option");
  firstOption.value = "";
  firstOption.textContent = "اختر اشتراكًا";
  paymentSubscription.append(firstOption);

  if (!data || data.length === 0) {
    subscriptionList.textContent = "لا توجد اشتراكات حتى الآن.";
    return;
  }

  data.forEach((subscription) => {
    const athlete = athletesCache.find(
      (item) => item.id === subscription.athlete_id
    );

    const athleteName = athlete
      ? athlete.full_name
      : "لاعب غير موجود";

    const remaining = Number(subscription.amount_due) -
      Number(subscription.amount_paid);

    const item = document.createElement("div");
    item.className = "data-row";

    const details = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = athleteName;

    const detail = document.createElement("span");
    detail.textContent =
      `${subscription.subscription_month} · المطلوب: ${subscription.amount_due} دج · المدفوع: ${subscription.amount_paid} دج · ${remaining <= 0 ? "مدفوع" : "متبقي: " + remaining + " دج"}`;

    details.append(name, detail);
    item.append(details);
    subscriptionList.append(item);

    const option = document.createElement("option");
    option.value = subscription.id;
    option.textContent =
      `${athleteName} · ${subscription.subscription_month} · المتبقي ${Math.max(0, remaining)} دج`;

    paymentSubscription.append(option);
  });
  }
  async function createSubscription(event) {
  event.preventDefault();

  const athleteId = subscriptionAthlete.value;
  const month = subscriptionMonth.value;
  const amountDue = Number(subscriptionAmountDue.value);

  if (!athleteId || !month || !Number.isFinite(amountDue) || amountDue < 0) {
    saySubscription("يرجى إدخال جميع بيانات الاشتراك بشكل صحيح.", "error");
    return;
  }

  const { error } = await client
    .from("subscriptions")
    .insert({
      athlete_id: athleteId,
      subscription_month: `${month}-01`,
      amount_due: amountDue
    });

  if (error) {
    if (error.code === "23505") {
      saySubscription("يوجد اشتراك لهذا اللاعب في هذا الشهر بالفعل.", "error");
    } else {
      saySubscription(showError("تعذر إنشاء الاشتراك", error), "error");
    }
    return;
  }

  saySubscription("تم إنشاء الاشتراك الشهري بنجاح.", "success");
  await loadSubscriptions();
  }
  async function saveSubscriptionPayment(event) {
  event.preventDefault();

  const subscriptionId = paymentSubscription.value;
  const amount = Number(paymentAmount.value);
  const notes = paymentNotes.value.trim();

  if (!subscriptionId || !Number.isFinite(amount) || amount <= 0) {
    saySubscription("اختر الاشتراك وأدخل مبلغًا صحيحًا.", "error");
    return;
  }

  const { error } = await client
    .from("subscription_payments")
    .insert({
      subscription_id: subscriptionId,
      amount,
      notes: notes || null
    });

  if (error) {
    saySubscription(showError("تعذر تسجيل الدفعة", error), "error");
    return;
  }

  paymentAmount.value = "";
  paymentNotes.value = "";

  saySubscription("تم تسجيل الدفعة وتحديث المبلغ المدفوع بنجاح.", "success");
  await loadSubscriptions();
  }
  async function loadAthletes() {
    const list = $("athlete-management-list");
    list.textContent = "يتم تحميل اللاعبين…";

    const { data, error } = await client
      .from("athletes")
      .select("id, full_name, birth_date, level, sport, notes, guardian_phone, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      list.textContent = "تعذر تحميل اللاعبين: " + error.message;
      sayAthlete("تعذر تحميل قائمة اللاعبين.", "error");
      return;
    }

    athletesCache = data || [];
    fillAttendanceAthletes();
    fillSubscriptionAthletes();
    list.replaceChildren();

    if (athletesCache.length === 0) {
      list.textContent = "لا يوجد لاعبون مسجلون بعد.";
      return;
    }

    athletesCache.forEach((athlete) => {
      const item = document.createElement("div");
      item.className = "data-row athlete-row";

      const details = document.createElement("div");
      details.className = "athlete-details";

      const name = document.createElement("strong");
      name.textContent = athlete.full_name || "بدون اسم";

      const info = document.createElement("span");
      info.textContent = [
        athlete.level || "المستوى غير محدد",
        athlete.sport || "الرياضة غير محددة",
        athlete.birth_date || ""
      ].filter(Boolean).join(" · ");

      details.append(name, info);

      if (athlete.notes) {
        const notes = document.createElement("span");
        notes.textContent = "ملاحظات: " + athlete.notes;
        details.append(notes);
      }

      const actions = document.createElement("div");
      actions.className = "athlete-actions";

      const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.className = "secondary-button";
      editButton.textContent = "تعديل";
      editButton.addEventListener("click", () => editAthlete(athlete.id));

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "secondary-button delete-button";
      deleteButton.textContent = "حذف";
      deleteButton.addEventListener("click", () => deleteAthlete(athlete.id));

      actions.append(editButton, deleteButton);
      item.append(details, actions);
      list.append(item);
    });
  }

  function editAthlete(id) {
    const athlete = athletesCache.find((item) => item.id === id);

    if (!athlete) {
      sayAthlete("لم نعثر على بيانات هذا اللاعب. حدّث القائمة وحاول مجددًا.", "error");
      return;
    }

    $("athlete-id").value = athlete.id;
    $("athlete-name").value = athlete.full_name || "";
    const guardianPhoneInput = $("athlete-guardian-phone");
if (guardianPhoneInput) guardianPhoneInput.value = athlete.guardian_phone || "";
    $("athlete-birth").value = athlete.birth_date || "";
    $("athlete-level").value = athlete.level || "";
    $("athlete-sport").value = athlete.sport || "";
    $("athlete-notes").value = athlete.notes || "";

    $("athlete-save").textContent = "حفظ التعديلات";
    $("athlete-cancel").hidden = false;

    sayAthlete("أنت تعدّل بيانات: " + athlete.full_name, "success");
    athleteForm.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function deleteAthlete(id) {
  const athlete = athletesCache.find((item) => item.id === id);
  if (!athlete) return;

  const confirmed = window.confirm(
    `هل أنت متأكد من حذف اللاعب "${athlete.full_name}" وجميع بياناته المرتبطة؟ لا يمكن التراجع عن هذا الحذف.`
  );

  if (!confirmed) return;

  sayAthlete("جارٍ حذف اللاعب…");

  const { error } = await client.rpc(
    "delete_athlete_and_related",
    { p_athlete_id: id }
  );

  if (error) {
    sayAthlete(showError("تعذر حذف اللاعب", error), "error");
    return;
  }

  if ($("athlete-id").value === id) resetAthleteForm();

  sayAthlete("تم حذف اللاعب وجميع بياناته المرتبطة بنجاح.", "success");

  await loadAthletes();
  await loadCounts();
  await loadAttendance();
    await loadSubscriptions();
  }

  async function saveAthlete(event) {
    event.preventDefault();

    const id = $("athlete-id").value;
    const fullName = $("athlete-name").value.trim();

    if (!fullName) {
      sayAthlete("يرجى كتابة الاسم الكامل للاعب.", "error");
      return;
    }

    const athleteData = {
  full_name: fullName,
  guardian_phone: $("athlete-guardian-phone")?.value.trim() || null,
  birth_date: $("athlete-birth").value || null,
  level: $("athlete-level").value || null,
  sport: $("athlete-sport").value || null,
  notes: $("athlete-notes").value.trim() || null
};

    const saveButton = $("athlete-save");
    saveButton.disabled = true;
    sayAthlete(id ? "جارٍ حفظ التعديلات…" : "جارٍ إضافة اللاعب…");

    try {
      let result;

      if (id) {
        result = await client
          .from("athletes")
          .update(athleteData)
          .eq("id", id)
          .select("id")
          .single();
      } else {
        result = await client
          .from("athletes")
          .insert(athleteData)
          .select("id")
          .single();
      }

      if (result.error) {
        sayAthlete(showError("تعذر حفظ بيانات اللاعب", result.error), "error");
        return;
      }

      resetAthleteForm();
      sayAthlete(
        id ? "تم تعديل بيانات اللاعب بنجاح." : "تمت إضافة اللاعب بنجاح.",
        "success"
      );

      await loadAthletes();
      await loadCounts();
      await loadUnpaidSubscriptions();
      await loadAttendance();
    } catch (error) {
      sayAthlete(showError("حدث خطأ أثناء الحفظ", error), "error");
    } finally {
      saveButton.disabled = false;
    }
  }

async function loadAttendance() {
  const list = $("attendance-list");
  list.textContent = "يتم تحميل سجل الحضور…";

  const { data, error } = await client
    .from("attendance")
    .select("id, athlete_id, session_date, status, created_at")
    .order("session_date", { ascending: false })
    .limit(100);

  if (error) {
    list.textContent = "تعذر تحميل سجل الحضور: " + error.message;
    sayAttendance("تعذر تحميل سجل الحضور.", "error");
    return;
  }

  list.replaceChildren();

  if (!data || data.length === 0) {
    list.textContent = "لا توجد سجلات حضور حتى الآن.";
    return;
  }

  data.forEach((record) => {
    const athlete = athletesCache.find(
      (item) => item.id === record.athlete_id
    );

    const item = document.createElement("div");
    item.className = "data-row athlete-row";

    const details = document.createElement("div");
    details.className = "athlete-details";

    const name = document.createElement("strong");
    name.textContent = athlete
      ? athlete.full_name
      : "لاعب غير موجود في القائمة";

    const detail = document.createElement("span");
    const statusText = record.status === "present"
      ? "حاضر"
      : record.status === "absent"
        ? "غائب"
        : record.status;

    detail.textContent =
      `${record.session_date} · ${statusText}`;

    details.append(name, detail);

    const actions = document.createElement("div");
    actions.className = "athlete-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "secondary-button";
    editButton.textContent = "تعديل";
    editButton.addEventListener("click", () => {
      editAttendance(record.id, record.status);
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "secondary-button delete-button";
    deleteButton.textContent = "حذف";
    deleteButton.addEventListener("click", () => {
      deleteAttendance(record.id);
    });

    actions.append(editButton, deleteButton);
    item.append(details, actions);
    list.append(item);
  });
}
  
async function editAttendance(id, currentStatus) {
  const newStatus = window.prompt(
    "اكتب حاضر أو غائب:",
    currentStatus === "present" ? "حاضر" : "غائب"
  );

  if (newStatus === null) return;

  const status = newStatus.trim() === "حاضر"
    ? "present"
    : newStatus.trim() === "غائب"
      ? "absent"
      : null;

  if (!status) {
    sayAttendance("يرجى كتابة حاضر أو غائب فقط.", "error");
    return;
  }

  const { error } = await client
    .from("attendance")
    .update({ status })
    .eq("id", id);

  if (error) {
    sayAttendance(showError("تعذر تعديل الحضور", error), "error");
    return;
  }

  sayAttendance("تم تعديل سجل الحضور بنجاح.", "success");
  await loadAttendance();
}
  
async function deleteAttendance(id) {
  const confirmed = window.confirm(
    "هل أنت متأكد من حذف سجل الحضور هذا؟ لا يمكن التراجع عن الحذف."
  );

  if (!confirmed) return;

  const { error } = await client
    .from("attendance")
    .delete()
    .eq("id", id);

  if (error) {
    sayAttendance(showError("تعذر حذف سجل الحضور", error), "error");
    return;
  }

  sayAttendance("تم حذف سجل الحضور بنجاح.", "success");

  await loadAttendance();
  await loadCounts();
}
  

  async function saveAttendance(event) {
    event.preventDefault();

    const athleteId = $("attendance-athlete").value;
    const sessionDate = $("attendance-date").value;
    const attendanceStatus = $("attendance-status").value;

    if (!athleteId || !sessionDate) {
      sayAttendance("يرجى اختيار اللاعب وتاريخ الحصة.", "error");
      return;
    }

    const button = attendanceForm.querySelector('button[type="submit"]');
    button.disabled = true;
    sayAttendance("جارٍ تسجيل الحضور…");

    try {
      const { data: { user }, error: userError } = await client.auth.getUser();

      if (userError || !user) {
        sayAttendance("انتهت جلسة الدخول. سجّل الدخول مجددًا.", "error");
        return;
      }

            const { error } = await client
        .from("attendance")
        .insert({
          athlete_id: athleteId,
          session_date: sessionDate,
          status: attendanceStatus,
          recorded_by: user.id
        });

      if (error) {
        if (error.code === "23505") {
          sayAttendance(
            "تم تسجيل حضور أو غياب هذا اللاعب مسبقًا في هذا اليوم.",
            "error"
          );
        } else {
          sayAttendance(showError("تعذر تسجيل الحضور", error), "error");
        }
        return;
      }

      sayAttendance("تم تسجيل الحضور بنجاح.", "success");
      await loadAttendance();
      await loadCounts();
    } catch (error) {
      sayAttendance(showError("حدث خطأ أثناء تسجيل الحضور", error), "error");
    } finally {
      button.disabled = false;
    }
  }

  async function loadCounts() {
  const now = new Date();
  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join("-");

  const results = await Promise.all([
    client.from("athletes").select("id", { count: "exact", head: true }),
    client.from("subscriptions").select("id", { count: "exact", head: true }),
    client.from("attendance").select("id", { count: "exact", head: true }),
    client.from("attendance").select("id", { count: "exact", head: true })
      .eq("session_date", today).eq("status", "present"),
    client.from("attendance").select("id", { count: "exact", head: true })
      .eq("session_date", today).eq("status", "absent"),
    client.from("subscription_payments").select("amount")
  ]);

  const ids = [
    "athlete-count",
    "subscription-count",
    "attendance-count",
    "present-count",
    "absent-count"
  ];

  results.slice(0, 5).forEach((result, index) => {
    $(ids[index]).textContent = result.error
      ? "—"
      : String(result.count ?? 0);
  });

  const payments = results[5];

  $("collected-count").textContent = payments.error
    ? "—"
    : (payments.data || [])
        .reduce((total, payment) => total + Number(payment.amount || 0), 0)
        .toLocaleString("fr-DZ");
  }
  async function loadUnpaidSubscriptions() {
    const list = $("unpaid-subscriptions");
    list.textContent = "يتم تحميل الاشتراكات…";

    const { data: subscriptions, error } = await client
      .from("subscriptions")
      .select("id, athlete_id, subscription_month, amount_due, amount_paid")
      .order("subscription_month", { ascending: true });

    if (error) {
      list.textContent = "تعذر تحميل الاشتراكات: " + error.message;
      return;
    }

    const unpaid = (subscriptions || []).filter(
      (sub) => Number(sub.amount_due || 0) > Number(sub.amount_paid || 0)
    );

    list.replaceChildren();

    if (!unpaid.length) {
      list.textContent = "لا توجد اشتراكات غير مدفوعة.";
      return;
    }

    const athleteIds = [...new Set(unpaid.map((sub) => sub.athlete_id))];

    const { data: athletes, error: athletesError } = await client
      .from("athletes")
      .select("id, full_name")
      .in("id", athleteIds);

    if (athletesError) {
      list.textContent = "تعذر تحميل أسماء اللاعبين: " + athletesError.message;
      return;
    }

    const names = new Map(
      (athletes || []).map((athlete) => [athlete.id, athlete.full_name])
    );

    const currentMonth = new Date().toISOString().slice(0, 7);

    unpaid.forEach((sub) => {
      const remaining =
        Number(sub.amount_due || 0) - Number(sub.amount_paid || 0);

      const month = String(sub.subscription_month || "").slice(0, 7);
      const overdue = month < currentMonth;

      const item = document.createElement("div");
      item.className = "data-row";

      const name = document.createElement("strong");
      name.textContent = names.get(sub.athlete_id) || "لاعب غير معروف";

      const detail = document.createElement("span");
      detail.textContent =
        `الشهر: ${month} · المتبقي: ${remaining.toLocaleString("fr-DZ")} دج · ` +
        (overdue ? "متأخر" : "غير مدفوع بالكامل");

      const payButton = document.createElement("button");
payButton.type = "button";
payButton.textContent = "تسجيل دفعة";

payButton.addEventListener("click", () => {
  paymentSubscription.value = sub.id;
  paymentAmount.value = remaining.toFixed(2);
  paymentNotes.value = `اشتراك شهر ${month}`;

  subscriptionPaymentForm.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

  paymentAmount.focus();
});

item.append(name, detail, payButton);
list.append(item);
    });
  }
  async function loadRecentAthletes() {
    const list = $("athlete-list");
    list.textContent = "يتم تحميل اللاعبين…";

    const { data, error } = await client
      .from("athletes")
      .select("id, full_name, level, sport, created_at")
      .order("created_at", { ascending: false })
      .limit(8);

    list.replaceChildren();

    if (error) {
      list.textContent = "تعذر تحميل اللاعبين: " + error.message;
      return;
    }

    if (!data?.length) {
      list.textContent = "لا يوجد لاعبون مسجلون بعد.";
      return;
    }

    data.forEach((athlete) => {
      const item = document.createElement("div");
      item.className = "data-row";

      const name = document.createElement("strong");
      name.textContent = athlete.full_name || "بدون اسم";

      const detail = document.createElement("span");
      detail.textContent = [
        athlete.level,
        athlete.sport
      ].filter(Boolean).join(" · ");

      item.append(name, detail);
      list.append(item);
    });
  }

  async function loadAnnouncements() {
  const list = $("announcement-list");
  if (!list) return;

  list.textContent = "يتم تحميل الإعلانات…";

  const { data, error } = await client
    .from("announcements")
    .select("id, title, content, created_at")
    .order("created_at", { ascending: false })
    .limit(20);

  list.replaceChildren();

  if (error) {
    list.textContent = "تعذر تحميل الإعلانات: " + error.message;
    return;
  }

  if (!data?.length) {
    list.textContent = "لا توجد إعلانات بعد.";
    return;
  }

  const { data: { user } } = await client.auth.getUser();
  let isAdmin = false;

  if (user) {
    const { data: profile } = await client
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    isAdmin = profile?.role === "admin";
  }

  data.forEach((announcement) => {
    const item = document.createElement("div");
    item.className = "data-row";

    const title = document.createElement("strong");
    title.textContent = announcement.title || "إعلان بدون عنوان";

    const content = document.createElement("p");
    content.textContent = announcement.content || "";

    item.append(title, content);

    if (isAdmin) {
      const actions = document.createElement("div");
      actions.className = "athlete-actions";

      const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.className = "secondary-button";
      editButton.textContent = "تعديل";

      editButton.addEventListener("click", () => {
        editAnnouncement(announcement);
      });

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "secondary-button delete-button";
      deleteButton.textContent = "حذف";

      deleteButton.addEventListener("click", () => {
        deleteAnnouncement(announcement.id);
      });

      actions.append(editButton, deleteButton);
      item.append(actions);
    }

    list.append(item);
  });
}
  async function editAnnouncement(announcement) {
  const newTitle = prompt("عدّل عنوان الإعلان:", announcement.title || "");

  if (newTitle === null) return;

  const newContent = prompt("عدّل نص الإعلان:", announcement.content || "");

  if (newContent === null) return;

  if (!newTitle.trim() || !newContent.trim()) {
    alert("العنوان والنص مطلوبان.");
    return;
  }

  const { error } = await client
    .from("announcements")
    .update({
      title: newTitle.trim(),
      content: newContent.trim()
    })
    .eq("id", announcement.id);

  if (error) {
    alert("تعذر تعديل الإعلان: " + error.message);
    return;
  }

  alert("تم تعديل الإعلان بنجاح.");
  await loadAnnouncements();
  }
  async function deleteAnnouncement(announcementId) {
  const confirmed = confirm("هل أنت متأكد من حذف هذا الإعلان نهائيًا؟");

  if (!confirmed) return;

  const { error } = await client
    .from("announcements")
    .delete()
    .eq("id", announcementId);

  if (error) {
    alert("تعذر حذف الإعلان: " + error.message);
    return;
  }

  alert("تم حذف الإعلان بنجاح.");
  await loadAnnouncements();
  }
  async function loadParentRequests() {
  const list = $("parent-requests-list");
  const athleteSelect = $("parent-request-athlete");

  if (!list || !athleteSelect) return;

  list.textContent = "يتم تحميل الطلبات…";
  athleteSelect.replaceChildren();

  const defaultOption = document.createElement("option");
  defaultOption.value = "";
  defaultOption.textContent = "اختر اللاعب";
  athleteSelect.append(defaultOption);

  const { data: athletes, error: athletesError } = await client
    .from("athletes")
    .select("id, full_name")
    .order("full_name");

  if (athletesError) {
    list.textContent = "تعذر تحميل اللاعبين: " + athletesError.message;
    return;
  }

  athletes.forEach((athlete) => {
    const option = document.createElement("option");
    option.value = athlete.id;
    option.textContent = athlete.full_name;
    athleteSelect.append(option);
  });

  const { data, error } = await client
    .from("parent_requests")
    .select("id, guardian_name, email, phone, athlete_name, relation, status, created_at")
    .order("created_at", { ascending: false });

  list.replaceChildren();

  if (error) {
    list.textContent = "تعذر تحميل الطلبات: " + error.message;
    return;
  }

  if (!data?.length) {
    list.textContent = "لا توجد طلبات حتى الآن.";
    return;
  }

  data.forEach((request) => {
    const item = document.createElement("div");
    item.className = "data-row";

    const details = document.createElement("p");
    details.textContent =
      "الولي: " + request.guardian_name +
      " | البريد: " + request.email +
      " | الهاتف: " + (request.phone || "غير محدد") +
      " | اللاعب المطلوب: " + request.athlete_name +
      " | القرابة: " + (request.relation || "غير محددة") +
      " | الحالة: " + request.status;

    item.append(details);

    if (request.status === "pending") {
      const approve = document.createElement("button");
      approve.type = "button";
      approve.textContent = "قبول الطلب";
      approve.className = "primary-button";

      approve.addEventListener("click", () => {
        const athleteId = athleteSelect.value;

        if (!athleteId) {
          alert("اختر اللاعب أولاً.");
          return;
        }

        updateParentRequestStatus(request.id, "approved", athleteId);
      });

      item.append(approve);
    }

    list.append(item);
  });
  }
async function updateParentRequestStatus(requestId, newStatus, athleteId) {
  if (newStatus === "approved") {
    if (!athleteId) {
      alert("اختر اللاعب أولاً.");
      return;
    }

    const { data, error } = await client.functions.invoke(
      "invite-parent-",
      {
        body: {
          request_id: requestId,
          athlete_id: athleteId
        }
      }
    );

    if (error) {
      alert("تعذر إرسال الدعوة: " + error.message);
      return;
    }

    if (!data?.success) {
      alert("تعذر إكمال العملية: " + (data?.error || "خطأ غير معروف"));
      return;
    }

    alert(data.message === "Invitation sent and athlete linked"
      ? "تم إرسال الدعوة وربط الولي باللاعب بنجاح."
      : "تم ربط الحساب الموجود باللاعب بنجاح.");

  } else if (newStatus === "rejected") {
    const { error } = await client
      .from("parent_requests")
      .update({
        status: "rejected",
        reviewed_at: new Date().toISOString()
      })
      .eq("id", requestId);

    if (error) {
      alert("تعذر رفض الطلب: " + error.message);
      return;
    }

    alert("تم رفض الطلب.");
  }

  await loadParentRequests();
}
async function submitParentRequest(event) {
  event.preventDefault();

  const guardian_name = $("request-guardian-name").value.trim();
  const email = $("request-email").value.trim();
  const phone = $("request-phone").value.trim();
  const athlete_name = $("request-athlete-name").value.trim();
  const relation = $("request-relation").value;

  parentRequestMessage.textContent = "جارٍ إرسال الطلب...";

  const { error } = await client
    .from("parent_requests")
    .insert({
      guardian_name,
      email,
      phone: phone || null,
      athlete_name,
      relation
    });

  if (error) {
    console.error("Parent request error:", error);
    parentRequestMessage.textContent =
      "خطأ: " + error.message + " (Code: " + error.code + ")";
    return;
  }

  parentRequestMessage.textContent =
    "تم إرسال طلبك بنجاح. ستتم مراجعته من إدارة الفريق.";

  parentRequestForm.reset();
}

  async function submitAdminAnnouncement(event) {
  event.preventDefault();

  const title = $("announcement-title").value.trim();
  const content = $("announcement-content").value.trim();
  const message = $("admin-announcement-message");

  if (!title || !content) {
    message.textContent = "يرجى كتابة عنوان الإعلان ونصه.";
    return;
  }

  message.textContent = "جارٍ نشر الإعلان...";

  const { data: { user }, error: userError } = await client.auth.getUser();

  if (userError || !user) {
    message.textContent = "يجب تسجيل دخول المسؤول أولاً.";
    return;
  }

  const { error } = await client
    .from("announcements")
    .insert({ title, content });

  if (error) {
    message.textContent = "تعذر نشر الإعلان: " + error.message;
    return;
  }

  message.textContent = "تم نشر الإعلان بنجاح.";
  $("admin-announcement-form").reset();

  await loadAnnouncements();

  if (typeof loadParentAnnouncements === "function") {
    await loadParentAnnouncements();
  }
}
  async function loadDashboard() {
  const { data: { user }, error: userError } = await client.auth.getUser();

  if (userError || !user) {
    showLogin();
    return;
  }

  const { data: profile, error: profileError } = await client
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    await client.auth.signOut();
    showLogin();
    say("لم نعثر على الملف الشخصي لهذا الحساب.", "error");
    return;
  }

  form.hidden = true;

  if (profile.role === "admin") {
    parentPanel.hidden = true;
    panel.hidden = false;

    $("admin-name").textContent =
      `مرحبًا، ${profile.full_name || "مدير الفريق"}`;

    resetAthleteForm();
    sayAthlete("");
    sayAttendance("");
    setTodayAsDefault();

    await Promise.all([
  loadAthletes(),
  loadCounts(),
  loadUnpaidSubscriptions(),
  loadRecentAthletes(),
  loadAnnouncements(),
  loadParentRequests()
]);

    await loadAttendance();
    fillSubscriptionAthletes();
    await loadSubscriptions();

    say("تم تسجيل الدخول بنجاح.", "success");
    return;
  }

  if (profile.role === "parent") {
    panel.hidden = true;
    parentPanel.hidden = false;

    $("parent-name").textContent =
      `مرحبًا، ${profile.full_name || "ولي الأمر"}`;
    await loadParentAthletes();
    await loadParentAttendance();
    await loadParentSubscriptions();
    await loadParentSchedule();
    await loadParentAnnouncements();
    say("تم تسجيل الدخول إلى بوابة الأولياء.", "success");
    return;
  }

  await client.auth.signOut();
  showLogin();
  say("هذا الحساب لا يملك صلاحية الدخول.", "error");
  }
  async function loadParentAthletes() {
  const { data: { user }, error: userError } = await client.auth.getUser();

  if (userError || !user) return;

  const container = $("parent-athletes");
  container.textContent = "جاري تحميل الأبناء...";

  const { data: links, error: linksError } = await client
    .from("guardian_links")
    .select("athlete_id, relation")
    .eq("guardian_id", user.id);

  if (linksError) {
    container.textContent = "تعذر تحميل بيانات الأبناء.";
    return;
  }

  if (!links || links.length === 0) {
    container.textContent = "لا يوجد أبناء مرتبطون بهذا الحساب حتى الآن.";
    return;
  }

  const athleteIds = links.map(link => link.athlete_id);

  const { data: athletes, error: athletesError } = await client
    .from("athletes")
    .select("id, full_name, birth_date, level, sport")
    .in("id", athleteIds);

  if (athletesError) {
    container.textContent = "تعذر تحميل معلومات الأبناء.";
    return;
  }

  container.replaceChildren();

  athletes.forEach(athlete => {
    const card = document.createElement("article");
    card.className = "data-card";

    const name = document.createElement("strong");
    name.textContent = athlete.full_name || "دون اسم";

    const details = document.createElement("p");
    details.textContent =
      `الرياضة: ${athlete.sport || "—"} | المستوى: ${athlete.level || "—"}`;

    const birth = document.createElement("p");
    birth.textContent = `تاريخ الميلاد: ${athlete.birth_date || "—"}`;

    card.append(name, details, birth);
    container.appendChild(card);
  });
  }
async function loadParentAttendance() {
  const container = $("parent-attendance");
  container.textContent = "جاري تحميل سجل الحضور...";

  const { data: { user }, error: userError } = await client.auth.getUser();

  if (userError || !user) {
    container.textContent = "يرجى تسجيل الدخول.";
    return;
  }

  const { data: links, error: linksError } = await client
    .from("guardian_links")
    .select("athlete_id")
    .eq("guardian_id", user.id);

  if (linksError || !links || links.length === 0) {
    container.textContent = "لا يوجد أبناء مرتبطون بهذا الحساب.";
    return;
  }

  const athleteIds = links.map(link => link.athlete_id);

  const { data: records, error } = await client
    .from("attendance")
    .select("athlete_id, session_date, status")
    .in("athlete_id", athleteIds)
    .order("session_date", { ascending: false });

  if (error) {
    container.textContent = "تعذر تحميل سجل الحضور.";
    return;
  }

  if (!records || records.length === 0) {
    container.textContent = "لا توجد سجلات حضور حتى الآن.";
    return;
  }

  const names = {};
  const { data: athletes } = await client
    .from("athletes")
    .select("id, full_name")
    .in("id", athleteIds);

  (athletes || []).forEach(a => {
    names[a.id] = a.full_name;
  });

  container.replaceChildren();

  records.forEach(record => {
    const card = document.createElement("article");
    card.className = "data-card";

    const name = document.createElement("strong");
    name.textContent = names[record.athlete_id] || "الابن";

    const date = document.createElement("p");
    date.textContent = `التاريخ: ${record.session_date}`;

    const status = document.createElement("p");
    status.textContent =
      `الحالة: ${record.status === "present" ? "حاضر" :
        record.status === "absent" ? "غائب" : record.status}`;

    card.append(name, date, status);
    container.appendChild(card);
  });
}
  async function loadParentSubscriptions() {
  const container = $("parent-subscriptions");
  container.textContent = "جاري تحميل الاشتراكات...";

  const { data: { user }, error: userError } =
    await client.auth.getUser();

  if (userError || !user) {
    container.textContent = "يرجى تسجيل الدخول.";
    return;
  }

  const { data: links, error: linksError } = await client
    .from("guardian_links")
    .select("athlete_id")
    .eq("guardian_id", user.id);

  if (linksError || !links || links.length === 0) {
    container.textContent = "لا يوجد أبناء مرتبطون بهذا الحساب.";
    return;
  }

  const athleteIds = links.map(link => link.athlete_id);

  const { data: subscriptions, error } = await client
    .from("subscriptions")
    .select("id, athlete_id, subscription_month, amount_due, amount_paid, status")
    .in("athlete_id", athleteIds)
    .order("subscription_month", { ascending: false });

  if (error) {
    container.textContent = "تعذر تحميل الاشتراكات.";
    return;
  }

  if (!subscriptions || subscriptions.length === 0) {
    container.textContent = "لا توجد اشتراكات مسجلة حتى الآن.";
    return;
  }

  const { data: athletes } = await client
    .from("athletes")
    .select("id, full_name")
    .in("id", athleteIds);

  const names = {};
  (athletes || []).forEach(a => {
    names[a.id] = a.full_name;
  });

  const subscriptionIds = subscriptions.map(s => s.id);

  const { data: payments, error: paymentsError } = await client
    .from("subscription_payments")
    .select("subscription_id, amount, payment_date, notes")
    .in("subscription_id", subscriptionIds)
    .order("payment_date", { ascending: false });

  if (paymentsError) {
    container.textContent = "تعذر تحميل تفاصيل التسديدات.";
    return;
  }

  container.replaceChildren();

  subscriptions.forEach(subscription => {
    const due = Number(subscription.amount_due || 0);
    const paid = Number(subscription.amount_paid || 0);
    const remaining = Math.max(0, due - paid);

    const card = document.createElement("article");
    card.className = "data-card";

    const name = document.createElement("h3");
    name.textContent = names[subscription.athlete_id] || "الابن";

    const month = document.createElement("p");
    month.textContent =
      `الشهر: ${subscription.subscription_month}`;

    const dueText = document.createElement("p");
    dueText.textContent = `المبلغ المطلوب: ${due} دج`;

    const paidText = document.createElement("p");
    paidText.textContent = `المبلغ المدفوع: ${paid} دج`;

    const remainingText = document.createElement("p");
    remainingText.textContent = `المبلغ المتبقي: ${remaining} دج`;

    const status = document.createElement("p");
    status.textContent = remaining === 0
      ? "حالة الاشتراك: مسدد بالكامل"
      : "حالة الاشتراك: غير مسدد بالكامل";

    card.append(name, month, dueText, paidText, remainingText, status);

    const subscriptionPayments =
      (payments || []).filter(p => p.subscription_id === subscription.id);

    if (subscriptionPayments.length > 0) {
      const heading = document.createElement("h4");
      heading.textContent = "تفاصيل التسديدات";
      card.appendChild(heading);

      subscriptionPayments.forEach(payment => {
        const item = document.createElement("p");
        const date = new Date(payment.payment_date)
          .toLocaleDateString("ar-DZ");

        item.textContent =
          `${date} — ${Number(payment.amount)} دج` +
          (payment.notes ? ` — ${payment.notes}` : "");

        card.appendChild(item);
      });
    }

    container.appendChild(card);
  });
  }
  async function loadParentSchedule() {
  const container = $("parent-schedule");
  container.textContent = "جاري تحميل جدول التدريب...";

  const { data, error } = await client
    .from("training_sessions")
    .select("group_name, weekday, start_time, sport")
    .order("weekday");

  if (error) {
    container.textContent = "تعذر تحميل جدول التدريب.";
    return;
  }

  if (!data || data.length === 0) {
    container.textContent = "لا توجد حصص تدريب مسجلة.";
    return;
  }

  container.replaceChildren();

  const days = {
    Saturday: "السبت",
    Sunday: "الأحد",
    Monday: "الإثنين",
    Tuesday: "الثلاثاء",
    Wednesday: "الأربعاء",
    Thursday: "الخميس",
    Friday: "الجمعة"
  };

  data.forEach(session => {
    const card = document.createElement("article");
    card.className = "data-card";

    const group = document.createElement("strong");
    group.textContent = session.group_name || "المجموعة";

    const day = document.createElement("p");
    day.textContent = `اليوم: ${days[session.weekday] || session.weekday}`;

    const time = document.createElement("p");
    time.textContent = `الساعة: ${(session.start_time || "").slice(0, 5)}`;

    const sport = document.createElement("p");
    sport.textContent = `الرياضة: ${session.sport || "—"}`;

    card.append(group, day, time, sport);
    container.appendChild(card);
  });
  }
  async function loadParentAnnouncements() {
  const container = $("parent-announcements");
  container.textContent = "جاري تحميل الإعلانات...";

  const { data, error } = await client
    .from("announcements")
    .select("title, content, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    container.textContent = "تعذر تحميل الإعلانات.";
    return;
  }

  if (!data || data.length === 0) {
    container.textContent = "لا توجد إعلانات حاليًا.";
    return;
  }

  container.replaceChildren();

  data.forEach(item => {
    const card = document.createElement("article");
    card.className = "data-card";

    const title = document.createElement("h3");
    title.textContent = item.title || "إعلان الفريق";

    const content = document.createElement("p");
    content.textContent = item.content || "";

    const date = document.createElement("small");
    date.textContent = item.created_at
      ? new Date(item.created_at).toLocaleDateString("ar-DZ")
      : "";

    card.append(title, content, date);
    container.appendChild(card);
  });
      }
  
  // إعدادات شعار الموقع وصورة الصفحة الرئيسية

  async function loadSiteSettings() {
    const { data, error } = await client
      .from("site_settings")
      .select("key, value");

    if (error) {
      console.error("Site settings error:", error);
      return;
    }

    const settings = Object.fromEntries(
      (data || []).map(item => [item.key, item.value])
    );

    if (settings.logo_url) {
      const logo = $("site-logo");
      if (logo) logo.src = settings.logo_url;
    }

    if (settings.hero_url) {
      const hero = $("site-hero-image");
      if (hero) {
        hero.src = settings.hero_url;
        hero.hidden = false;
      }

      const heroMark = $("hero-mark");
      if (heroMark) heroMark.hidden = true;
    }
  }

  async function uploadSiteImage(file, folder) {
    if (!file) return null;

    if (!file.type.startsWith("image/")) {
      throw new Error("يرجى اختيار صورة فقط.");
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error("حجم الصورة يجب ألا يتجاوز 5 ميغابايت.");
    }

    const extension = file.name.split(".").pop().toLowerCase();
    const path = `${folder}/${Date.now()}-${crypto.randomUUID()}.${extension}`;

    const { error } = await client.storage
      .from("site-assets")
      .upload(path, file, {
        contentType: file.type,
        cacheControl: "3600",
        upsert: false
      });

    if (error) throw error;

    const { data } = client.storage
      .from("site-assets")
      .getPublicUrl(path);

    return data.publicUrl;
  }

  function setupImagePreview(inputId, previewId) {
    const input = $(inputId);
    const preview = $(previewId);

    if (!input || !preview) return;

    input.addEventListener("change", () => {
      const file = input.files?.[0];

      if (!file) {
        preview.hidden = true;
        return;
      }

      preview.src = URL.createObjectURL(file);
      preview.hidden = false;
    });
  }

  async function saveSiteSettings(event) {
    event.preventDefault();

    const button = $("site-settings-form")
      .querySelector('button[type="submit"]');

    const message = $("site-settings-message");
    const logoFile = $("site-logo-file").files[0];
    const heroFile = $("site-hero-file").files[0];

    if (!logoFile && !heroFile) {
      message.textContent = "اختر شعاراً أو صورة لحفظها.";
      return;
    }

    button.disabled = true;
    message.textContent = "جارٍ رفع الصور وحفظ الإعدادات...";

    try {
      const settings = [];

      if (logoFile) {
        const url = await uploadSiteImage(logoFile, "logo");
        settings.push({ key: "logo_url", value: url });
      }

      if (heroFile) {
        const url = await uploadSiteImage(heroFile, "hero");
        settings.push({ key: "hero_url", value: url });
      }

      const { error } = await client
        .from("site_settings")
        .upsert(settings, { onConflict: "key" });

      if (error) throw error;

      await loadSiteSettings();

      $("site-settings-form").reset();
      $("site-logo-preview").hidden = true;
      $("site-hero-preview").hidden = true;

      message.textContent = "تم حفظ صور الموقع بنجاح.";
      message.className = "notice success";

    } catch (error) {
      console.error("Save site settings error:", error);
      message.textContent = "تعذر حفظ الصور: " + error.message;
      message.className = "notice error";

    } finally {
      button.disabled = false;
    }
  }

  async function start() {
    if (!window.supabase?.createClient) {
      setStatus("تعذر تحميل مكتبة Supabase. تحقق من اتصال الإنترنت.", "error");
      return;
    }

    if (!configured()) {
      setStatus("أضف رابط Supabase والمفتاح العام في ملف config.js.", "warning");
      return;
    }

    try {
  client = window.supabase.createClient(
    window.ATLAS_SUPABASE_URL,
    window.ATLAS_SUPABASE_ANON_KEY
  );

  setStatus("تم إنشاء اتصال Supabase بنجاح.", "success");
} catch (error) {
  console.error("Supabase error:", error);
  setStatus("خطأ في الاتصال: " + error.message, "error");
  return;
    }

    setStatus("تم إعداد الاتصال. يمكنك تسجيل دخول المسؤول.", "success");
await loadSiteSettings();

setupImagePreview("site-logo-file", "site-logo-preview");
setupImagePreview("site-hero-file", "site-hero-preview");

const siteSettingsForm = $("site-settings-form");

if (siteSettingsForm) {
  siteSettingsForm.addEventListener("submit", saveSiteSettings);
}
 
    client.auth.onAuthStateChange(
      (event, session) => {
        if (event === "PASSWORD_RECOVERY" && session) {
          $("password-recovery-section").style.display = "block";
          form.hidden = true;
          panel.hidden = true;
          parentPanel.hidden = true;
          $("new-password").focus();
        }
      }
    );
   const { data: { session }, error } = await client.auth.getSession();

    if (error) {
      setStatus("تعذر التحقق من جلسة الدخول: " + error.message, "error");
      return;
    }

    const recoverySection = $("password-recovery-section");

if (session && recoverySection && recoverySection.style.display !== "block") {
  await loadDashboard();
}

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!client) {
      say("الاتصال بقاعدة البيانات غير جاهز. أعد تحميل الصفحة.", "error");
      return;
    }

    say("جارٍ تسجيل الدخول…");

    const { error } = await client.auth.signInWithPassword({
      email: $("email").value.trim(),
      password: $("password").value
    });

    if (error) {
      say("تعذر تسجيل الدخول: " + error.message, "error");
      return;
    }

    await loadDashboard();
  });

  athleteForm.addEventListener("submit", (event) => {
  alert("تم الضغط على زر حفظ اللاعب ووصل الحدث إلى الاستمارة.");
  saveAthlete(event);
});

  $("athlete-cancel").addEventListener("click", () => {
    resetAthleteForm();
    sayAthlete("تم إلغاء التعديل.");
  });

  $("refresh-athletes").addEventListener("click", async () => {
  sayAthlete("جارٍ تحديث القائمة…");
  await loadAthletes();
  await loadAttendance();
  sayAthlete("تم تحديث قائمة اللاعبين والحضور.", "success");
});

  attendanceForm.addEventListener("submit", saveAttendance);
if (subscriptionCreateForm) {
  subscriptionCreateForm.addEventListener("submit", createSubscription);
}

if (subscriptionPaymentForm) {
  subscriptionPaymentForm.addEventListener("submit", saveSubscriptionPayment);
}

if (refreshSubscriptionsButton) {
  refreshSubscriptionsButton.addEventListener("click", loadSubscriptions);
}
  $("logout-button").addEventListener("click", async () => {
    if (client) await client.auth.signOut();
    resetAthleteForm();
    showLogin();
    say("تم تسجيل الخروج.");
  });
if (parentRequestForm) {
  parentRequestForm.addEventListener("submit", submitParentRequest);
}
    const adminAnnouncementForm = $("admin-announcement-form");

if (adminAnnouncementForm) {
  adminAnnouncementForm.addEventListener(
    "submit",
    submitAdminAnnouncement
  );
}
  
const forgotPasswordButton = $("forgot-password");

if (forgotPasswordButton) {
  forgotPasswordButton.addEventListener("click", async () => {
    const email = $("email").value.trim();

    if (!email) {
      alert("أدخل البريد الإلكتروني أولاً.");
      $("email").focus();
      return;
    }

    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin
    });

    if (error) {
      alert("تعذر إرسال رسالة الاستعادة: " + error.message);
      return;
    }

    alert("تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني.");
  });
}

const recoveryForm = $("password-recovery-form");

if (recoveryForm) {
  recoveryForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const newPassword = $("new-password").value;
    const confirmPassword = $("confirm-password").value;

    if (newPassword.length < 8) {
      alert("كلمة المرور يجب أن تحتوي على 8 أحرف على الأقل.");
      return;
    }

    if (newPassword !== confirmPassword) {
      alert("كلمتا المرور غير متطابقتين.");
      return;
    }

    const { error } = await client.auth.updateUser({
      password: newPassword
    });

    if (error) {
      alert("تعذر تغيير كلمة المرور: " + error.message);
      return;
    }

    alert("تم تغيير كلمة المرور بنجاح.");
    recoveryForm.reset();
    $("password-recovery-section").style.display = "none";
    showLogin();
    });
}

}

  start().catch((error) => {
  console.error("START ERROR:", error.stack || error);
  setStatus(
    "خطأ التشغيل: " + error.message +
    " | التفاصيل: " + (error.stack || ""),
    "error"
  );
});
})();
