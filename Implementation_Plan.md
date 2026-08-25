# Implementation Plan: Google Auth UI Integration

## Objective
Seamlessly integrate a "Continue with Google" button into the existing login and sign-up modal without disrupting the current aesthetic. The new UI component must perfectly match the existing environment's tint, font, and theme.

## 1. State Management (`src/context/AuthContext.jsx`)
Before updating the UI, the context needs to provide the authentication method.
- **Action**: Implement `signInWithGoogle` inside `AuthContext.jsx`.
- **Logic**: Use `supabase.auth.signInWithOAuth({ provider: 'google' })`.
- **Error Handling**: Set standard `authError` states if the popup gets blocked or the network fails.
- **Export**: Expose the function through the context provider so the modal can access it.

## 2. UI Component Placement (`src/components/AuthModal.jsx`)
The Google Sign-In button should be placed where it is accessible but unobtrusive.
- **Location**: Below the primary forms (Login / Sign Up) and beneath the `--- OR ---` divider.
- **Hierarchy**: Position it directly alongside (below) the "Quick Guest Access" button.
- **Spacing**: Add a small margin (`marginBottom: '0.5rem'`) to the Guest Access button to separate it neatly from the new Google button.

## 3. Theming & Styling (CSS & Inline Styles)
To ensure the button matches the environment without "making a fuss," it must strictly inherit the existing CSS structure.
- **Classes**: Use `className="btn btn-secondary"`. This automatically applies the existing glass-morphism tints, border styles, text colors, font family, and hover animations that are native to the application.
- **Sizing**: 
  - `width: '100%'` (to span the full modal width).
  - `padding: '0.55rem'` (matches the exact padding of the guest button).
  - `fontSize: '0.825rem'` (matches the exact font scale of the modal).
- **Typography**: The font will automatically inherit the application's global sans-serif font due to the `.btn` class. The text should read "Continue with Google".

## 4. Iconography
Instead of importing a heavy external library for one icon, we will use a raw, optimized inline SVG.
- **SVG Specs**: 15x15 dimensions (perfectly matches the `UserCheck` Lucide icon above it).
- **Colors**: Standard 4-color Google logo to make it recognizable, yet small enough that the colors do not clash with the minimal theme.

## 5. Execution Summary
1. `AuthContext.jsx` updated to provide the Google OAuth method.
2. `AuthModal.jsx` updated to consume the method.
3. The button UI was built using existing `.btn-secondary` classes to guarantee 100% thematic consistency.

*Note: These changes have already been applied to your codebase in the previous step.*
