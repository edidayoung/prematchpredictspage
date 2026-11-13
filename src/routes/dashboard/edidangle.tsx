import { createFileRoute } from "@tanstack/react-router";
import { Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/dashboard/edidangle")({
  component: EdidangleLayout,
});

function EdidangleLayout() {
  return <Outlet />;
}
