# SkillConnect

A simple, beginner-friendly **skill-swap platform**. Teach what you know, learn what you want, and connect with people who are a mutual match — no backend, no install.

## Run it
Just open **`index.html`** in any modern browser. That's it.
All data is stored in your browser via `localStorage` (it persists between visits on the same browser).

## Pages
1. **Home** — what it is + how it works
2. **Login / Register** — create an account or sign in
3. **Profile** — your details, your teach/learn skills, swap activity
4. **Add Skills** — add skills you can teach and skills you want to learn
5. **Find Users** — browse/search people; matches are highlighted and ranked
6. **Swap Requests** — incoming (accept/reject) and sent requests

## "Tables" (localStorage keys)
- **Users** — `sc_users`
- **Skills** — `sc_skills` (shared catalog)
- **UserSkills** — `sc_user_skills` (links a user to a skill as `teach` or `learn`, with a proficiency `level` on teach skills)
- **SwapRequests** — `sc_swap_requests`
- **Messages** — `sc_messages` (chat tied to a swap)
- **NotifRead** — `sc_notif_read` (per-user read notifications)

## Extra features
- **Skill levels** — teach skills carry a Beginner→Expert level (editable inline on Add Skills, shown on Profile/Find).
- **Chat** — once a swap is *accepted*, a 💬 Message button opens a conversation thread (Requests → accepted → Message).
- **Notifications** — a 🔔 bell with an unread badge alerts you to incoming requests, accepted swaps, perfect matches and new messages.
- **Delete account** — in Profile → Edit profile (removes your data, swaps and messages).

> Tip: if you opened the app before these were added, click **Reset demo data** so the seeded demo skills get proficiency levels.

## Matching
A **Perfect swap ★** = the other person teaches something you want **and** wants something you can teach.
A **Partial match ◐** = one direction matches.

## Demo accounts (pre-seeded)
| Name | Email | Password | Location | Teaches | Wants |
|------|-------|----------|----------|---------|-------|
| Samriddhi | samriddhi@demo.com | demo123 | Karnal, Haryana | Canva | Excel |
| Sanvi | sanvi@demo.com | demo123 | Chandigarh | Excel, Power BI | Canva |
| Rudra | rudra@demo.com | demo123 | Delhi | Digital Marketing | Power BI |

Samriddhi ⇄ Sanvi is a perfect swap. Use **Reset demo data** in the footer to start fresh.

> Note: passwords are stored in plain text in the browser — this is a learning demo, not production-secure.
