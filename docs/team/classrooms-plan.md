# Plan: classrooms, sharing and feedback

Status: Awaiting Alex. Nothing here is built.

Decided by Alex on 2027-01-01: an online service, sharing with the student's teacher and invited family only, and students joining with a class code.

## What people can do

| Who | Signs in with | Can do |
|---|---|---|
| Administrator | A link sent to their email | Invite and remove teachers, see every class in their school |
| Teacher | A link sent to their email | Create classes, share a class code, approve students, give feedback |
| Student | Class code, then a first name or nickname | Share a drawing, read feedback |
| Family member | A link sent to their email, after an invitation | See and give feedback on one student's shared drawings |

Example: one administrator, 5 teachers, 10 students each. No limit is built around those numbers.

No one has a password, so the rule against storing them still holds. People who don't join a class use the app exactly as they do today, with nothing sent online.

## How it works

**Joining.** The teacher reads out a code. The student types it and their first name, and the teacher taps Allow. Approval matters because a code alone could be passed around, and because it stops one student opening another's work on a new iPad. Teachers can replace a code at any time.

**Sharing.** Drawings stay on the device until the student taps Share on a finished one. Only that picture, its scene, its caption and the student's first name go online. Students can take a shared drawing back.

**Feedback.** The teacher or family member writes a comment or picks a sticker. Students can react with a sticker but can't write back, which keeps this from becoming a chat. Teachers can see and remove family comments.

**Family invitations.** A family member is added only when the teacher approves the invitation. The student can't invite anyone alone.

**Parental gate.** It comes before entering a class code, and before any teacher, family or administrator screen.

## What we store

- Adults: name, email, role.
- Students: first name or nickname, class, shared drawings, feedback. No email, birthday, photo or location.
- Proposed deletion: a shared drawing when the student or teacher removes it, and a whole class 60 days after the teacher closes it.

## Service

Recommendation: Supabase (database, sign-in and picture storage together).
- The Pro plan starts at $25 a month. Email delivery and a second project for testing would add to that.
- Its database can enforce who sees what, so a teacher can't open another class even if the app has a bug. Each rule gets its own test.
- It supports students without an email. Those sign-ins are limited by default to 30 an hour from one internet address, and a whole school often shares one, so that limit has to be raised and tested.
- Its terms include a data processing agreement. Independent security audit reports come only with higher plans, and some school districts ask for them.

## Privacy law: needs a lawyer before real students use it

- COPPA covers children under 13 in the US. The amended rule's compliance date was April 22, 2026, so it applies now.
- The FTC considered letting schools give consent in place of parents, but did not add that to the rule. It says it still follows its existing guidance for schools. Whether a teacher's or school's approval is enough for this app is the main question for the lawyer.
- Families using this without a school would need verified parental consent. The plan avoids that at first by requiring a class.
- Schools will also ask about FERPA, and many states have their own student privacy laws.
- Also needed: a privacy policy, a retention policy, and updated App Store privacy answers.

## Build order

1. **Classes.** Administrator, teacher and student roles, class codes, approval, and the access rules with tests. Made-up data only.
2. **Sharing and teacher feedback.** Share button, teacher's view of the class, comments and stickers.
3. **Family.** Invitations, family view, teacher controls.
4. **Ready for real students.** Lawyer's changes, deletion, privacy policy, security review, then a pilot with one class.

Steps 1 to 3 can go ahead while the legal questions are open, because they use no real student information.

## Rules this changes

- Design guide, section 6: "No sign-in, chat with strangers, or public sharing on drawing screens" stays. Sign-in lives on separate adult screens, behind the gate.
- `CLAUDE.md`: saved work is no longer only in localStorage for students who join a class.
- "No third-party SDKs": Supabase's code library would be an exception. It would handle only sign-in and saving, never ads or tracking. The alternative is calling the service directly without the library.

## Questions for Alex

1. Is Supabase at about $25 a month and up all right?
2. Is a library exception all right, or should the app call the service directly?
3. Is 60 days the right time to keep a closed class?
4. Who can review the privacy questions?

## Sources

- [FTC amended COPPA rule, April 22, 2025](https://www.govinfo.gov/content/pkg/FR-2025-04-22/html/2025-05904.htm)
- [Supabase pricing](https://supabase.com/pricing), [terms](https://supabase.com/terms), [data processing agreement](https://supabase.com/legal/dpa), [sign-in without an email](https://supabase.com/docs/guides/auth/auth-anonymous)
