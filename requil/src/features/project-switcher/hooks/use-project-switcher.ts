import { useCallback, useRef, useState } from 'react';
import { useProjectActions, useProjectId, useRegistry } from '@entities/project';
import { useIsOverlayOpen, useShellOverlays, type ShellOverlay } from '@features/shortcuts';

type UseProjectSwitcherParams = { onShowFindings: () => void };

export const PROJECT_FILTER_MIN_COUNT = 8;

export const useProjectSwitcher = ({ onShowFindings }: UseProjectSwitcherParams) => {
  const registry = useRegistry();
  const activeId = useProjectId();
  const { openProject } = useProjectActions();
  const { openOverlay, closeOverlay } = useShellOverlays();
  const isDialogOpen = useIsOverlayOpen('new-project');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const buttonRef = useRef<HTMLButtonElement>(null);
  const focusButton = useCallback(() => buttonRef.current?.focus(), []);
  const closeMenu = useCallback(() => {
    setIsMenuOpen(false);
    setFilter('');
  }, []);
  const returnFromMenu = useCallback(() => {
    closeMenu();
    focusButton();
  }, [closeMenu, focusButton]);

  const activeName = registry.projects.find((project) => project.id === activeId)?.name ?? activeId ?? 'Project';
  const isFilterShown = registry.projects.length >= PROJECT_FILTER_MIN_COUNT;
  const wanted = filter.trim().toLocaleLowerCase();
  const projects = wanted
    ? registry.projects.filter((project) => `${project.name} ${project.id}`.toLocaleLowerCase().includes(wanted))
    : registry.projects;
  const currentProject = registry.projects.find((project) => project.id === activeId) ?? null;
  const otherProjects = projects.filter((project) => project.id !== activeId);

  const handleSelect = (projectId: string) => {
    returnFromMenu();
    if (projectId !== activeId) openProject(projectId);
  };

  const handleOverlay = (overlay: ShellOverlay) => {
    returnFromMenu();
    openOverlay(overlay);
  };

  const handleShowFindings = () => {
    returnFromMenu();
    onShowFindings();
  };

  const closeDialog = useCallback(() => {
    closeOverlay('new-project');
    focusButton();
  }, [closeOverlay, focusButton]);

  return {
    registry,
    projects,
    currentProject,
    otherProjects,
    activeId,
    activeName,
    isMenuOpen,
    isDialogOpen,
    isFilterShown,
    filter,
    setFilter,
    buttonRef,
    closeMenu,
    returnFromMenu,
    toggleMenu: () => (isMenuOpen ? closeMenu() : setIsMenuOpen(true)),
    closeDialog,
    handleSelect,
    handleCreate: () => handleOverlay('new-project'),
    handleSearch: () => handleOverlay('palette'),
    handleShortcuts: () => handleOverlay('shortcuts'),
    handleShowFindings,
  };
};
