/* =====================================================
   SkillConnect — data layer (localStorage)
   Simulates 4 tables: Users, Skills, UserSkills, SwapRequests
   NOTE: passwords are stored in plain text — this is a
   learning/demo app only, not production-secure.
   ===================================================== */
const Store = (function () {
  "use strict";

  const KEYS = {
    users: "sc_users",
    skills: "sc_skills",
    userSkills: "sc_user_skills",
    swaps: "sc_swap_requests",
    messages: "sc_messages",
    notifRead: "sc_notif_read",
    session: "sc_session",
    seeded: "sc_seeded_v2",
  };

  const LEVELS = ["Beginner", "Intermediate", "Advanced", "Expert"];

  /* ---- low-level ---- */
  const read = (k, fallback) => {
    try { return JSON.parse(localStorage.getItem(k)) ?? fallback; }
    catch { return fallback; }
  };
  const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const uid = () =>
    Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* ---- table accessors ---- */
  const getUsers = () => read(KEYS.users, []);
  const setUsers = (u) => write(KEYS.users, u);
  const getSkills = () => read(KEYS.skills, []);
  const setSkills = (s) => write(KEYS.skills, s);
  const getUserSkills = () => read(KEYS.userSkills, []);
  const setUserSkills = (us) => write(KEYS.userSkills, us);
  const getSwaps = () => read(KEYS.swaps, []);
  const setSwaps = (sw) => write(KEYS.swaps, sw);

  /* ---- Users ---- */
  function getUserById(id) {
    return getUsers().find((u) => u.id === id) || null;
  }
  function getUserByEmail(email) {
    const e = (email || "").trim().toLowerCase();
    return getUsers().find((u) => u.email.toLowerCase() === e) || null;
  }
  function registerUser({ name, email, password, bio = "", location = "" }) {
    if (getUserByEmail(email)) throw new Error("An account with that email already exists.");
    const users = getUsers();
    const user = {
      id: uid(), name: name.trim(), email: email.trim(),
      password, bio: bio.trim(), location: location.trim(),
      createdAt: new Date().toISOString(),
    };
    users.push(user);
    setUsers(users);
    return user;
  }
  function updateUser(id, patch) {
    const users = getUsers();
    const i = users.findIndex((u) => u.id === id);
    if (i === -1) return null;
    users[i] = { ...users[i], ...patch };
    setUsers(users);
    return users[i];
  }

  /* ---- Session ---- */
  function login(email, password) {
    const user = getUserByEmail(email);
    if (!user || user.password !== password)
      throw new Error("Invalid email or password.");
    write(KEYS.session, user.id);
    return user;
  }
  function logout() { localStorage.removeItem(KEYS.session); }
  function currentUser() {
    const id = read(KEYS.session, null);
    return id ? getUserById(id) : null;
  }

  /* ---- Skills (shared catalog) ---- */
  // Returns existing skill (case-insensitive) or creates a new one.
  function ensureSkill(name, category = "Other") {
    const clean = (name || "").trim();
    if (!clean) return null;
    const skills = getSkills();
    let s = skills.find((x) => x.name.toLowerCase() === clean.toLowerCase());
    if (s) return s;
    s = { id: uid(), name: clean, category };
    skills.push(s);
    setSkills(skills);
    return s;
  }
  function getSkillById(id) { return getSkills().find((s) => s.id === id) || null; }
  function skillName(id) { const s = getSkillById(id); return s ? s.name : "—"; }

  /* ---- UserSkills (type: 'teach' | 'learn') ---- */
  function getUserSkillRows(userId) {
    return getUserSkills().filter((r) => r.userId === userId);
  }
  function getUserSkillsByType(userId, type) {
    return getUserSkillRows(userId)
      .filter((r) => r.type === type)
      .map((r) => ({ ...r, skill: getSkillById(r.skillId) }))
      .filter((r) => r.skill);
  }
  function addUserSkill(userId, skillName, type, category = "Other", level = null) {
    const skill = ensureSkill(skillName, category);
    if (!skill) return null;
    const rows = getUserSkills();
    if (rows.some((r) => r.userId === userId && r.skillId === skill.id && r.type === type))
      return null; // already added
    // proficiency level only applies to skills you teach
    const lvl = type === "teach" ? (LEVELS.includes(level) ? level : "Intermediate") : null;
    const row = { id: uid(), userId, skillId: skill.id, type, level: lvl };
    rows.push(row);
    setUserSkills(rows);
    return row;
  }
  function updateUserSkillLevel(rowId, level) {
    if (!LEVELS.includes(level)) return null;
    const rows = getUserSkills();
    const i = rows.findIndex((r) => r.id === rowId);
    if (i === -1 || rows[i].type !== "teach") return null;
    rows[i].level = level;
    setUserSkills(rows);
    return rows[i];
  }
  function removeUserSkill(rowId) {
    setUserSkills(getUserSkills().filter((r) => r.id !== rowId));
  }

  /* ---- SwapRequests ---- */
  function createSwap({ fromUserId, toUserId, offerSkillId, wantSkillId }) {
    const swaps = getSwaps();
    const swap = {
      id: uid(), fromUserId, toUserId, offerSkillId, wantSkillId,
      status: "pending", createdAt: new Date().toISOString(),
    };
    swaps.push(swap);
    setSwaps(swaps);
    return swap;
  }
  function getSwapById(id) { return getSwaps().find((s) => s.id === id) || null; }
  function setSwapStatus(id, status) {
    const swaps = getSwaps();
    const i = swaps.findIndex((s) => s.id === id);
    if (i === -1) return null;
    swaps[i].status = status;
    setSwaps(swaps);
    return swaps[i];
  }
  function swapsFor(userId) {
    const all = getSwaps();
    return {
      incoming: all.filter((s) => s.toUserId === userId),
      outgoing: all.filter((s) => s.fromUserId === userId),
    };
  }

  /* ---- Account deletion ---- */
  function deleteUser(userId) {
    setUsers(getUsers().filter((u) => u.id !== userId));
    setUserSkills(getUserSkills().filter((r) => r.userId !== userId));
    const keptSwaps = getSwaps().filter((s) => s.fromUserId !== userId && s.toUserId !== userId);
    const removedSwapIds = new Set(
      getSwaps().filter((s) => s.fromUserId === userId || s.toUserId === userId).map((s) => s.id)
    );
    setSwaps(keptSwaps);
    setMessages(getMessages().filter((m) => !removedSwapIds.has(m.swapId)));
    const reads = read(KEYS.notifRead, {});
    delete reads[userId];
    write(KEYS.notifRead, reads);
    if (currentUser() && currentUser().id === userId) logout();
  }

  /* ---- Messages (chat) ---- */
  const getMessages = () => read(KEYS.messages, []);
  const setMessages = (m) => write(KEYS.messages, m);
  function messagesForSwap(swapId) {
    return getMessages().filter((m) => m.swapId === swapId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }
  function addMessage(swapId, fromUserId, body) {
    const text = (body || "").trim();
    if (!text) return null;
    const msgs = getMessages();
    const msg = { id: uid(), swapId, fromUserId, body: text, createdAt: new Date().toISOString() };
    msgs.push(msg);
    setMessages(msgs);
    return msg;
  }

  /* ---- Notifications (derived events + per-user read tracking) ---- */
  function getReadSet(userId) {
    const all = read(KEYS.notifRead, {});
    return new Set(all[userId] || []);
  }
  function markRead(userId, ids) {
    const all = read(KEYS.notifRead, {});
    const set = new Set(all[userId] || []);
    ids.forEach((id) => set.add(id));
    all[userId] = [...set];
    write(KEYS.notifRead, all);
  }
  function notifications(userId) {
    const out = [];
    const { incoming, outgoing } = swapsFor(userId);

    incoming.filter((s) => s.status === "pending").forEach((s) => {
      const from = getUserById(s.fromUserId);
      out.push({ id: "req:" + s.id, icon: "📥",
        text: `Swap request from ${from ? from.name : "someone"}`,
        href: "#/requests", time: s.createdAt });
    });
    outgoing.filter((s) => s.status === "accepted").forEach((s) => {
      const to = getUserById(s.toUserId);
      out.push({ id: "acc:" + s.id, icon: "✅",
        text: `${to ? to.name : "Someone"} accepted your swap`,
        href: "#/requests", time: s.createdAt });
    });
    // perfect matches with other users
    getUsers().filter((u) => u.id !== userId).forEach((u) => {
      if (matchInfo(userId, u.id).level === "perfect")
        out.push({ id: "match:" + u.id, icon: "★",
          text: `Perfect swap match: ${u.name}`, href: "#/find", time: u.createdAt });
    });
    // new chat messages addressed to me (in my swaps, not sent by me)
    const mySwapIds = new Set([...incoming, ...outgoing].map((s) => s.id));
    getMessages().filter((m) => mySwapIds.has(m.swapId) && m.fromUserId !== userId).forEach((m) => {
      const from = getUserById(m.fromUserId);
      out.push({ id: "msg:" + m.id, icon: "💬",
        text: `New message from ${from ? from.name : "someone"}`,
        href: "#/chat/" + m.swapId, time: m.createdAt });
    });

    const readSet = getReadSet(userId);
    out.forEach((n) => (n.read = readSet.has(n.id)));
    out.sort((a, b) => (b.time || "").localeCompare(a.time || ""));
    return out;
  }
  function unreadCount(userId) {
    return notifications(userId).filter((n) => !n.read).length;
  }

  /* ---- Matching ----
     Perfect swap = they teach something I want AND they want something I teach. */
  function matchInfo(meId, otherId) {
    const iTeach = new Set(getUserSkillsByType(meId, "teach").map((r) => r.skillId));
    const iLearn = new Set(getUserSkillsByType(meId, "learn").map((r) => r.skillId));
    const theyTeach = getUserSkillsByType(otherId, "teach").map((r) => r.skillId);
    const theyLearn = getUserSkillsByType(otherId, "learn").map((r) => r.skillId);

    const theyCanTeachMe = theyTeach.filter((id) => iLearn.has(id)); // skills I want, they offer
    const iCanTeachThem = theyLearn.filter((id) => iTeach.has(id));  // skills they want, I offer

    let level = "none";
    if (theyCanTeachMe.length && iCanTeachThem.length) level = "perfect";
    else if (theyCanTeachMe.length || iCanTeachThem.length) level = "partial";

    return { level, theyCanTeachMe, iCanTeachThem };
  }

  /* ---- Seed: skill catalog + Rahul/Priya demo ---- */
  function seedIfEmpty() {
    if (read(KEYS.seeded, false)) return;
    // (Re)seed. Clearing data tables lets a seed-version bump replace the old demo content.
    [KEYS.users, KEYS.skills, KEYS.userSkills, KEYS.swaps, KEYS.messages, KEYS.session].forEach((k) => localStorage.removeItem(k));

    const catalog = {
      "Design": ["Canva", "Adobe Photoshop", "Figma", "Logo Design", "Video Editing"],
      "Data": ["Power BI", "Microsoft Excel", "Data Visualization", "SQL", "Python"],
      "Marketing": ["Digital Marketing", "SEO", "Social Media Marketing", "Content Writing"],
      "Tech": ["HTML & CSS", "JavaScript", "Web Development", "App Development"],
      "Soft Skills": ["Public Speaking", "Leadership", "Communication", "Time Management"],
      "Languages": ["English", "Spanish", "French", "German"],
      "Other": ["Photography", "Guitar", "Cooking", "Fitness Coaching"],
    };
    Object.entries(catalog).forEach(([cat, names]) =>
      names.forEach((n) => ensureSkill(n, cat))
    );

    // Demo users: Samriddhi <-> Sanvi is a perfect swap.
    const samriddhi = registerUser({ name: "Samriddhi", email: "samriddhi@demo.com", password: "demo123", bio: "Design enthusiast who loves making things look good.", location: "Karnal, Haryana" });
    const sanvi     = registerUser({ name: "Sanvi",     email: "sanvi@demo.com",     password: "demo123", bio: "Data analyst happy to teach spreadsheets.", location: "Chandigarh" });
    const rudra     = registerUser({ name: "Rudra",     email: "rudra@demo.com",     password: "demo123", bio: "Marketing student exploring analytics.", location: "Delhi" });

    addUserSkill(samriddhi.id, "Canva", "teach", "Design", "Expert");
    addUserSkill(samriddhi.id, "Microsoft Excel", "learn", "Data");

    addUserSkill(sanvi.id, "Microsoft Excel", "teach", "Data", "Advanced");
    addUserSkill(sanvi.id, "Power BI", "teach", "Data", "Intermediate");
    addUserSkill(sanvi.id, "Canva", "learn", "Design");

    addUserSkill(rudra.id, "Digital Marketing", "teach", "Marketing", "Advanced");
    addUserSkill(rudra.id, "Power BI", "learn", "Data");

    // a sample pending request: Rudra -> Sanvi (offer Digital Marketing, want Power BI)
    const dm = ensureSkill("Digital Marketing"); const pbi = ensureSkill("Power BI");
    createSwap({ fromUserId: rudra.id, toUserId: sanvi.id, offerSkillId: dm.id, wantSkillId: pbi.id });

    write(KEYS.seeded, true);
  }

  function resetAll() {
    Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
    seedIfEmpty();
  }

  return {
    seedIfEmpty, resetAll, LEVELS,
    // users / session
    registerUser, updateUser, deleteUser, login, logout, currentUser,
    getUsers, getUserById,
    // skills
    getSkills, getSkillById, skillName, ensureSkill,
    // user skills
    getUserSkillsByType, addUserSkill, updateUserSkillLevel, removeUserSkill,
    // swaps
    createSwap, getSwapById, setSwapStatus, swapsFor,
    // messages
    messagesForSwap, addMessage,
    // notifications
    notifications, unreadCount, markRead,
    // matching
    matchInfo,
  };
})();
