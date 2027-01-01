import { fireEvent, screen } from "@testing-library/react";

// Finds a button by its label or its words. Searching by role is slow on the drawing screen, which has
// over 40 buttons, and made tests run past their time limit.
export const button = (name) =>
  screen.queryByLabelText(name, { selector: "button" }) || screen.getByText(name, { selector: "button" });
export const tap = (name) => fireEvent.click(button(name));

export function makeProfile(name) {
  tap("New Profile");
  fireEvent.change(screen.getByLabelText("What should we call you?"), { target: { value: name } });
  tap("Start Exploring");
}

// jsdom has no matchMedia, which the app uses to spot phone-sized screens.
export const showWideScreen = () => {
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
};
