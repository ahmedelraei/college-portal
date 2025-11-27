# Payment Section Redesign Plan

## Goal
Redesign the payment section in `apps/frontend/app/courses/page.tsx` to be modern, visually appealing, and user-friendly, matching the "premium" aesthetic of the rest of the application.

## Proposed Changes

### `apps/frontend/app/courses/page.tsx`

1.  **Modernize Payment Method Selection**:
    *   Replace the standard vertical list with a more grid-like or spacious vertical layout.
    *   Use **rich selection cards** that highlight significantly when selected (border color, subtle background, shadow).
    *   Add **smooth animations** (using `framer-motion` if available, or CSS transitions) for selection states.
    *   **Paymob (Recommended)**: Give it a distinct look (e.g., a subtle gradient border or a "Recommended" badge that hangs off the card elegantly).
    *   **Icons**: Ensure icons are large and clear. Use a colored background circle for icons.

2.  **Enhanced Order Summary**:
    *   Make the summary card sticky and visually consistent with the payment options.
    *   Use a glassmorphism effect or a clean solid background with a subtle border.
    *   Clearer separation between line items and the total.

3.  **Visual Details**:
    *   **Typography**: Use clearer fonts for headings and prices.
    *   **Colors**: Stick to the primary brand color (likely Blue/Slate) but add accents for the selected state.
    *   **Feedback**: Show a clear checkmark or "Selected" indicator.

4.  **Code Structure**:
    *   Keep the logic for `handlePayment` and state management (`paymentMethod`) intact.
    *   Refactor the JSX to be cleaner and more modular if possible (though keeping it in the file for now as requested).

## Verification Plan

### Manual Verification
1.  **Visual Check**:
    *   Open the `/courses` page (after selecting courses and proceeding to review/payment).
    *   Verify that the payment section looks modern and aligns with the design requirements.
    *   Check dark mode and light mode compatibility.
2.  **Interaction Check**:
    *   Click on different payment methods.
    *   Verify that the selection state updates correctly and animations are smooth.
    *   Check that the "Paymob" specific details (redirect notice) appear/disappear correctly.
3.  **Functionality Check**:
    *   Ensure the "Pay" button updates its text based on the selected method.
    *   Click "Pay" and ensure the correct handler is called (mock payment flow).
