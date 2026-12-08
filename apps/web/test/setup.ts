import "@testing-library/jest-dom/jest-globals";
import { afterEach } from "@jest/globals";
import { cleanup } from "@testing-library/preact";

afterEach(cleanup);

// jsdom has no layout, so scrolling is a no-op.
window.scrollTo = () => undefined;
