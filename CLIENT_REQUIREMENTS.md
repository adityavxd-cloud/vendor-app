# SWIFT SECRETARY – CLIENT REQUIREMENTS

> Note: Project actually uses **Expo / React Native** (not React Native CLI), Express + MongoDB backend, Expo Router. Admin panel is built inside the same app (`/admin` routes). Recovered from chat history on 2026-12-26.

---

# DOCUMENT 1 — COMPLETE CLIENT REQUIREMENTS IMPLEMENTATION

You are working on my existing project, **Swift Secretary – Service-Based Application System**.

The project includes:
- React Native CLI mobile application.
- Node.js and Express backend.
- MongoDB database.
- Admin Panel.
- Field Staff / Outside Employee application.

IMPORTANT: Do not create a completely new project. First inspect the existing source code, folder structure, APIs, database models, authentication, and UI. Then implement all missing client requirements without breaking existing working functionality.

## 1. BILINGUAL APPLICATION – MANDATORY

Every screen must support:
- English
- Hindi

Requirements:
- Add a language toggle accessible throughout the application.
- All headings, labels, questions, buttons, instructions, validation errors, and notifications must be translated.
- Changing the language must update the complete screen immediately.
- Save the user's language preference.
- Use proper Hindi translations, not random transliterations.

## 2. TEXT-TO-SPEECH – SPEAKER ICON ON EVERY QUESTION

Every question, instruction, and relevant screen must have a speaker icon.

Requirements:
- Add a speaker icon beside every question.
- On clicking it, read the text aloud.
- Support Hindi and English speech.
- Support natural Hinglish pronunciation where appropriate.
- Stop or pause speech when requested.
- Do not play multiple speech requests simultaneously.
- Use a suitable React Native text-to-speech library.

## 3. VOICE-TO-TEXT – MICROPHONE ICON IN EVERY ANSWER FIELD

Every answer field must have a microphone icon inside or beside it.

Requirements:
- User can speak instead of typing.
- Convert speech into text and populate the corresponding answer field.
- Support Hindi and English voice input.
- Allow users to edit the transcribed text.
- Save the original voice recording as an audio file.
- Upload audio securely to the backend.
- Link every audio recording to its corresponding question, user, employee, and submission.
- Maintain the audio file in the Admin Panel.
- Admin must be able to play and review the original recording.
- Show recording, upload, and upload-failed states.
- Ask for microphone permission appropriately.

IMPORTANT: Saving only the transcribed text is NOT sufficient. The original voice clip must also be saved.

## 4. EMPLOYEE / FIELD STAFF REGISTRATION

Create a complete employee registration workflow.

Include:
- Full name
- Mobile number
- Email address
- Age
- Address
- Current location
- Profile photograph
- Identity document type
- Identity document number
- Identity document upload
- Bank account holder name
- Bank account number
- IFSC code
- Work experience
- Skills and qualifications
- Assigned services
- Service areas
- Emergency contact

Add appropriate validation and secure handling of personal information.

## 5. EMPLOYEE LOGIN AND OTP AUTHENTICATION

Implement:
- Email-based OTP login.
- Signup and login.
- OTP verification.
- Resend OTP with cooldown.
- OTP expiration.
- Logout.
- Secure session/token handling.
- Show/hide password wherever passwords are used.
- Clear and accurate validation messages.

Fix the existing bug where a valid email is accepted and an OTP confirmation is displayed, but the screen still shows "Valid email is required".

Use the same normalized email value for validation and API requests. Do not hardcode email addresses or development OTPs.

Send actual OTP emails through the configured SMTP service. Do not show a successful OTP message unless the backend confirms the request.

## 6. EMPLOYEE QUESTIONNAIRE AND FIELD WORKFLOW

Build the question-based field staff workflow.

Requirements:
- Display questions in an organized sequence.
- Every question supports English and Hindi.
- Every question has a speaker icon.
- Every answer field has a microphone icon.
- Support text, voice-to-text, and relevant document/photo uploads.
- Save original voice clips against the correct question.
- Allow employees to review answers before submitting.
- Save progress if the employee exits and returns.
- Validate mandatory answers.
- Display submission status.

Do not invent client-specific questions. Reuse questions from existing client specifications or existing project data. Keep question management configurable through the Admin Panel.

## 7. EMPLOYEE DASHBOARD

Create a professional employee dashboard showing:
- Employee profile.
- Assigned work.
- Pending tasks.
- Completed tasks.
- Today's activity.
- Attendance/status.
- Assigned service areas.
- Notifications.
- Submission history.

Employees should be able to view and update permitted profile information.

## 8. LOCATION AND TRACKING

Implement location features with user permission.

Requirements:
- Capture employee location when required.
- Allow employees to mark their service area.
- Admin can view authorized employee locations.
- Show location updates and last updated time.
- Support attendance or field-visit location records where applicable.
- Handle location permission denial gracefully.
- Do not track users secretly or without permission.

## 9. ADMIN PANEL – COMPLETE MANAGEMENT

Build or update the Admin Panel with secure admin authentication and role-based access.

Admin dashboard should include:

A. Employee Management
- View employees.
- Add and edit employee records.
- Activate/deactivate employees.
- Review employee documents.
- View assigned services and areas.
- View employee activity.

B. Questionnaire Management
- Add, edit, and delete questions.
- Maintain Hindi and English versions.
- Mark questions mandatory or optional.
- Organize questions into sections.
- Assign questionnaires to employees.

C. Voice Recording Management
- View original audio recordings.
- Play and review audio.
- View associated question and employee.
- View transcription.
- Download recordings only for authorized administrators.

D. Location Management
- View authorized employee locations.
- View last location update.
- View assigned service areas.
- Review relevant field activity.

E. Reports and Submissions
- View completed and pending submissions.
- Review employee responses.
- View attached documents and audio files.
- Filter by employee, date, status, and question.
- Export reports where appropriate.

F. Service Management
- Add, edit, and remove services.
- Manage service categories.
- Manage service pricing.
- Assign services to employees.

## 10. SERVICE CATEGORIES

Support configurable service categories, including:
- Carpenter
- Barber
- Cleaning
- Security Guard
- Other services managed by Admin.

Display:
- Service name.
- Description.
- Price.
- Reviews and ratings.
- Available service providers.
- Estimated arrival options: 5, 10, 20, and 25 minutes.

Implement booking functionality if the customer booking module exists in the current project.

## 11. NOTIFICATIONS

Implement notifications for:
- New task assignments.
- New questionnaire assignments.
- Submission confirmation.
- Task status changes.
- Admin announcements.
- Relevant booking updates.

## 12. DATABASE AND BACKEND

Use the existing Node.js backend and MongoDB Atlas configuration.

Create or update the necessary database models and APIs for:
- Employees
- Admins
- Authentication and OTP
- Questions
- Questionnaires
- Responses
- Audio recordings
- Documents
- Locations
- Attendance
- Services
- Bookings
- Notifications

Requirements:
- Proper validation.
- Secure password hashing.
- Role-based authorization.
- Secure file uploads.
- Error handling.
- Consistent API responses.
- Never expose passwords, OTP secrets, bank details, or private documents in logs.
- Do not store uploaded audio files only on the temporary server filesystem. Use durable storage.
- Keep environment variables and secrets outside GitHub.

## 13. UI / UX DESIGN

Maintain a premium, professional, modern design.

Requirements:
- Use the existing Swift Secretary branding and client-provided logo.
- Use the exact logo colors consistently.
- Circular rotating logo on splash screen.
- Consistent logo treatment on login and signup screens.
- Clean typography and readable layouts.
- Proper loading, empty, success, and error states.
- Responsive layouts.
- English/Hindi language toggle.
- Speaker and microphone icons must be clearly visible and usable.
- Avoid placeholder text and demo labels in the final application.

## 14. TESTING AND BUG FIXES

After implementation, test:
- English and Hindi translation on every screen.
- Speaker functionality on every question.
- Hindi and English text-to-speech.
- Microphone permissions.
- Voice-to-text.
- Original audio recording upload and playback.
- Employee registration and login.
- Real OTP email delivery.
- Admin authentication and permissions.
- Questionnaire submission.
- Database persistence.
- Location permission and updates.
- Document and audio access restrictions.

Fix existing bugs without removing working functionality.

## 15. IMPLEMENTATION RULES

1. First inspect the complete frontend and backend.
2. Prepare a checklist of existing features and missing requirements.
3. Implement features in logical phases.
4. Reuse existing components and APIs where possible.
5. Do not duplicate screens or create conflicting API endpoints.
6. Do not use fake data as proof of successful integration.
7. Do not show success messages when an operation has failed.
8. Do not break existing authentication or database configuration.
9. Do not hardcode credentials, OTPs, or user data.
10. Do not delete existing project files without checking dependencies.
11. Connect the mobile app, backend, database, and Admin Panel properly.
12. Test each feature before marking it complete.

## FINAL DELIVERABLE

I need a working Swift Secretary system with:
- React Native Employee / Field Staff App.
- Complete Node.js backend.
- MongoDB Atlas database integration.
- Admin Panel.
- English and Hindi support on every screen.
- Text-to-speech for every question.
- Voice-to-text in every answer field.
- Original audio recording storage linked to each question.
- Employee management.
- Questionnaire management.
- Location management.
- Reports and submissions.
- Secure authentication and real email OTP.

Do not simply change the UI or add non-functional icons. Every feature must have working frontend, backend, and database integration wherever required.

At the end, provide:
- Files created and modified.
- APIs added or updated.
- Database models added or updated.
- Libraries installed.
- Features completed.
- Features still pending.
- Testing results.
- Any configuration or credentials required from the client.

Start by auditing the existing project and then implement the requirements systematically.

---

# DOCUMENT 2 — UPDATED LOGIN FLOW, PROFILE COMPLETION & COMPANY TRAINING

Implement the following additional client requirements in the existing Swift Secretary Employee App.

IMPORTANT: This requirement updates the previous onboarding workflow. Do not force employees to complete the entire Sections A–K form before their first login.

## 1. FIRST-TIME REGISTRATION – ONLY 4 FIELDS

The first registration screen must contain ONLY these four fields:

1. Full Name
2. Age
3. Gender
4. Mobile Number

After entering these four details:

- Validate all four fields.
- Send OTP directly to the entered mobile number using the configured SMS OTP provider.
- Verify OTP.
- After successful OTP verification, immediately log the employee into the application.
- Create the employee account in MongoDB.
- Generate a secure authentication token.
- Do not require email, password, Aadhaar, PCC, medical certificate or other documents during initial login.
- Prevent duplicate accounts for the same verified mobile number.
- Allow OTP resend with cooldown and expiry.
- Show accurate API error messages.

Do not use fake OTPs or development OTPs in production.

## 2. AFTER LOGIN – EMPLOYEE DASHBOARD

After successful OTP login, redirect the employee to a professional dashboard.

Display:
- Welcome message with employee name.
- Profile completion percentage.
- Complete Your Profile button.
- Pending document uploads.
- Training section.
- Training progress.
- Notifications.
- Application verification status.

The employee must be able to access the dashboard immediately after mobile OTP login.

## 3. COMPLETE PROFILE – UNLOCK ALL SECTIONS

After initial login, provide a separate Complete Your Profile workflow.

This workflow must contain the previously specified Annexure-A Sections A–K.

Unlock all profile sections after initial login.

Sections:
- A: Basic Details, Physical Attributes and KYC.
- B: Bank, UPI and Payout Details.
- C: Staff Categorization and optional demographic details.
- D: Six-Photo Portfolio and Introduction Video.
- E: Special Skills, Education and Qualifications.
- F: Nature and Client Satisfaction Pitch.
- G: Food Preferences, Favourite Dishes and Allergies.
- H: Habits and Lifestyle.
- I: Dressing Sense and Tour Attire.
- J: Shift, Location, Travel Readiness and Training.
- K: English, Passport and Personality Development.

Requirements:
- Employees can fill sections gradually.
- Save draft automatically.
- Resume incomplete profiles after login.
- Show section-wise completion status.
- Allow employees to edit permitted information.
- Show mandatory and optional fields clearly.
- Show missing document alerts.
- Submit the full profile for Admin review when mandatory requirements are met.

IMPORTANT:
Initial mobile OTP login and complete employee profile verification are two separate processes.

An employee can log in before completing the profile, but must not be marked Active or assigned restricted work until the required documents and approvals are complete.

## 4. COMPANY-PROVIDED EMPLOYEE TRAINING MODULE

The client also provides training to employees.

Build a dedicated Training section in the Employee App and a Training Management section in the Admin Panel.

EMPLOYEE TRAINING DASHBOARD:
Display:
- Available training programs.
- Assigned training.
- Training description.
- Training language.
- Trainer details.
- Training schedule.
- Online or offline training type.
- Training duration.
- Training location or meeting link.
- Training status.
- Completion percentage.

TRAINING CONTENT:
Support:
- Training videos.
- PDF training materials.
- Images and documents.
- Audio lessons.
- Written instructions.
- Quizzes and assessments.
- Training acknowledgements.

TRAINING WORKFLOW:
1. Admin creates a training program.
2. Admin uploads training videos, PDFs, documents and materials.
3. Admin assigns training to selected employees or employee groups.
4. Employee receives a notification.
5. Employee opens and completes assigned lessons.
6. Track lesson completion and progress.
7. Employee completes the assessment if configured.
8. Record training completion date and result.
9. Admin can review progress and completion.
10. Generate a training completion report.

ADMIN TRAINING MANAGEMENT:
Admin must be able to:
- Create and edit training programs.
- Upload PDF training materials.
- Upload training videos and audio.
- Add descriptions and instructions.
- Set training language: Hindi or English.
- Set online/offline training type.
- Add trainer name and schedule.
- Assign training to employees.
- Track employee progress.
- View assessment results.
- Mark attendance for offline sessions.
- Record completion status.
- Issue a training completion certificate if configured.

TRAINING STATUS:
- Not Assigned
- Assigned
- In Progress
- Assessment Pending
- Completed
- Failed / Retake Required

Do not automatically mark a training program completed merely because an employee opened it.

## 5. TRAINING AND PROFILE VERIFICATION RULES

Keep these statuses separate:

A. Login Status:
- Registered
- OTP Verified
- Logged In

B. Profile Status:
- Incomplete
- Draft
- Submitted
- Under Review
- Rejected
- Approved
- Active
- Inactive

C. Training Status:
- Not Assigned
- Assigned
- In Progress
- Completed
- Retake Required

Admin must be able to configure whether particular training programs are mandatory before an employee becomes eligible for activation or work assignment.

The existing PCC and Medical Fitness Certificate verification requirements must remain unchanged.

## 6. BACKEND AND DATABASE UPDATES

Update existing backend APIs and database models.

Employee registration:
- POST /api/auth/register
- POST /api/auth/send-otp
- POST /api/auth/verify-otp
- GET /api/auth/me

Profile:
- GET /api/employee/profile
- PUT /api/employee/profile
- POST /api/employee/profile/submit
- GET /api/employee/profile/progress

Training:
- GET /api/employee/trainings
- GET /api/employee/trainings/:id
- POST /api/employee/trainings/:id/progress
- POST /api/employee/trainings/:id/complete
- GET /api/admin/trainings
- POST /api/admin/trainings
- PUT /api/admin/trainings/:id
- POST /api/admin/trainings/:id/assign
- GET /api/admin/trainings/:id/progress

Adapt endpoint names to the existing API architecture if equivalent routes already exist. Do not create duplicate endpoints.

Create or update database models for:
- Employee registration.
- OTP verification.
- Employee profile.
- Profile completion.
- Training programs.
- Training lessons.
- Training assignments.
- Training progress.
- Training assessments.
- Training certificates.

Use secure authentication, validation and role-based permissions.

## 7. FINAL USER EXPERIENCE

The final flow must be:

FIRST:
Name → Age → Gender → Mobile Number → OTP Verification → Direct Login.

SECOND:
Employee Dashboard → Complete Your Profile → Sections A–K → Upload Documents → Submit for Admin Verification.

THIRD:
Training Dashboard → Assigned Training → Watch/Read Lessons → Complete Assessment → Training Completion.

FOURTH:
Admin reviews documents, profile, and training progress → Approves application → Activates employee when all required conditions are satisfied.

Do not combine initial registration with the full onboarding form.

Implement and test this complete flow in the existing Swift Secretary project.

---

# DOCUMENT 3 — CRITICAL BUG FIX – SWIFT SECRETARY SIGNUP, EMAIL OTP & PERFORMANCE

Act as a senior React Native and Node.js backend developer.

My existing Swift Secretary application has critical signup and OTP bugs. Inspect the entire existing authentication flow and fix the actual root causes.

IMPORTANT: Do not create a new project or redesign the application. Preserve the existing UI and branding.

## 1. CURRENT BUGS

1. User fills in the signup form.
2. User enters a valid email address.
3. User clicks the Send OTP button.
4. Button displays "Send OTP..." but no proper response is shown.
5. No OTP email arrives in the user's inbox.
6. The application allows signup without OTP verification.
7. Some screens respond very slowly or remain stuck loading.

Fix all these problems.

## 2. FIX SEND OTP BUTTON

When the user clicks Send OTP:

- Validate the entered email.
- Trim leading and trailing spaces.
- Normalize email consistently.
- Call the real backend OTP API.
- Show a loading indicator only while the request is processing.
- Disable repeated clicks during processing.
- Display a clear success message only after the backend confirms successful OTP dispatch.
- Display the actual backend error if the request fails.
- Do not leave the button loading indefinitely.
- Add appropriate request timeout and retry handling.

The button must never display a false success message.

## 3. REAL EMAIL OTP DELIVERY

Inspect the existing Node.js mailService and SMTP configuration.

Check:
- SMTP_HOST
- SMTP_PORT
- SMTP_USER
- SMTP_PASS
- SMTP_FROM
- EMAIL_PROVIDER
- Email transport configuration.

Requirements:

- Send a real OTP to the exact email entered by the user.
- Use the configured SMTP provider.
- Verify SMTP connectivity.
- Verify SMTP authentication.
- Handle email delivery errors.
- Log useful diagnostic errors without exposing passwords or OTPs.
- Use a professional Swift Secretary OTP email template.
- Include OTP expiration information.
- Do not use devOtp in production.
- Do not return OTP values in production API responses.
- Never claim an email was delivered if the SMTP operation failed.

If SMTP is not configured, show a clear configuration error instead of pretending OTP was sent.

## 4. OTP VERIFICATION IS MANDATORY

This is the most important requirement.

Currently signup is possible without entering and verifying OTP. This must be fixed.

Implement the following workflow:

Step 1: User enters signup details.

Step 2: User clicks Send OTP.

Step 3: Backend generates a secure random OTP and stores a hashed OTP with:
- Email address
- Expiry timestamp
- Verification status
- Attempt count
- Resend cooldown

Step 4: Send OTP to the user's email.

Step 5: Display the OTP verification screen.

Step 6: User enters OTP.

Step 7: Backend validates:
- OTP correctness
- Expiration
- Email matching
- Attempt limits
- Verification status

Step 8: Only after successful backend verification, allow signup completion.

IMPORTANT SECURITY RULES:

- Frontend validation alone is not sufficient.
- Backend must enforce OTP verification.
- Never trust a frontend boolean such as isVerified.
- Do not create an active account before successful verification.
- Do not allow API calls to bypass OTP verification.
- Expired OTPs must be rejected.
- Incorrect OTPs must be rejected.
- Limit repeated verification attempts.
- Add resend cooldown.
- Invalidate old OTPs when a new OTP is generated.
- Prevent duplicate account creation.
- OTP must be single-use.

If the user tries to complete signup without OTP verification, return HTTP 403 with a clear error.

## 5. FIX EMAIL VALIDATION BUG

Previously, the application displayed both:
- "Verification code sent to [email]"
- "Valid email is required"

even when the email was valid.

Fix the root cause.

Use one normalized email value for:
- Input state
- Email validation
- OTP API request
- OTP verification
- Signup submission

Clear old validation errors when the user enters a valid email.

Do not display success and error messages simultaneously.

## 6. SIGNUP AND LOGIN SECURITY

- Enforce OTP verification on the backend.
- Ensure signup cannot bypass verification.
- Ensure login follows the configured authentication method.
- Do not automatically log in an unverified user.
- Generate authentication tokens only after successful authentication.
- Hash passwords securely if password-based signup is retained.
- Add proper logout and token expiration handling.

Do not remove the existing password and confirm-password fields unless the existing client-approved flow specifically requires their removal.

IMPORTANT: Keep the separate first-time employee registration requirement in mind: Name, Age, Gender and Mobile Number followed by mobile OTP. Do not accidentally mix mobile OTP and email OTP workflows. Inspect the existing screens and implement each intended authentication flow consistently.

## 7. FIX SLOW APPLICATION PERFORMANCE

Audit the complete application and identify why screens and API requests are slow.

Check:
- Repeated API requests.
- Duplicate useEffect calls.
- Unnecessary component re-renders.
- Slow MongoDB queries.
- Missing database indexes.
- Slow SMTP operations.
- Large image assets.
- Unoptimized image loading.
- Unnecessary backend middleware.
- Infinite loading states.
- Requests without timeout.
- Blocking operations on the main UI thread.

Optimize the code without breaking existing features.

Requirements:
- Show immediate button feedback.
- Add proper loading and error states.
- Avoid unnecessary API calls.
- Use database indexes for appropriate fields.
- Optimize images and list rendering.
- Keep UI interactions responsive.
- Prevent duplicate form submissions.

Do not hide errors or fake faster responses.

## 8. BACKEND AND FRONTEND TESTING

Test these scenarios:

1. Valid email → OTP request.
2. Invalid email → validation error.
3. Valid email → actual OTP email received.
4. Correct OTP → verification succeeds.
5. Incorrect OTP → verification fails.
6. Expired OTP → verification fails.
7. Resend OTP → old OTP becomes invalid.
8. Signup without OTP → blocked.
9. Signup with incorrect OTP → blocked.
10. Signup with verified OTP → succeeds.
11. Duplicate email registration → handled correctly.
12. SMTP failure → clear error displayed.
13. Multiple rapid button clicks → no duplicate OTP requests.
14. Slow network → loading and timeout handled properly.

Also test the actual backend API directly, not just the frontend.

## 9. FINAL REPORT

After fixing, provide:

- Root cause of the OTP issue.
- Root cause of signup bypass.
- SMTP configuration status.
- Files modified.
- APIs modified.
- Security improvements.
- Performance improvements.
- Test results.
- Any remaining configuration required.

Do not mark the task complete until real OTP delivery and mandatory backend verification have both been tested successfully.

Start by auditing the existing signup screen, authentication APIs, OTP service, mailService, and database models. Then fix the issues systematically.
