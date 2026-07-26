"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import WorkspaceSidebar from "@/components/WorkspaceSidebar";
import TopBar from "@/components/TopBar";
import { useAppStore } from "@/lib/store";
import {
  DragDropContext,
  Droppable,
  Draggable,
  DropResult,
} from "@hello-pangea/dnd";
import {
  Plus,
  Trash,
  Calendar,
  CheckSquare,
  MessageSquare,
  Paperclip,
  X,
  UserPlus,
  ChevronLeft,
  Sparkles,
  Layers,
  CalendarDays,
} from "lucide-react";
import DotMatrixBackground from "@/components/visual-system/DotMatrixBackground";
import IroncladSymbol from "@/components/visual-system/IroncladSymbol";

export default function BoardPage() {
  const params = useParams();
  const router = useRouter();
  const workspaceId = params?.workspaceId as string;
  const boardId = params?.boardId as string;

  const { refreshTrigger, triggerRefresh, currentUser } = useAppStore();

  const [board, setBoard] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  // Active Card Modal state
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [activeCard, setActiveCard] = useState<any>(null);
  const [cardModalLoading, setCardModalLoading] = useState(false);

  // View mode tab state (Kanban, List, Calendar reserved spaces)
  const [activeTab, setActiveTab] = useState("kanban");

  // Inline forms
  const [newListTitle, setNewListTitle] = useState("");
  const [showAddList, setShowAddList] = useState(false);
  const [addingCardToListId, setAddingCardToListId] = useState<string | null>(null);
  const [newCardTitle, setNewCardTitle] = useState("");

  // Card modal sub-features states
  const [newComment, setNewComment] = useState("");
  const [newChecklistTitle, setNewChecklistTitle] = useState("");
  const [newAttachName, setNewAttachName] = useState("");
  const [newAttachUrl, setNewAttachUrl] = useState("");
  const [isEditingCardDesc, setIsEditingCardDesc] = useState(false);
  const [cardDescInput, setCardDescInput] = useState("");

  // Setup mount check to avoid SSR hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch Board details
  const fetchBoard = () => {
    if (!boardId) return;
    fetch(`/api/boards/${boardId}`)
      .then((res) => {
        if (!res.ok) throw new Error("Board not found");
        return res.json();
      })
      .then((data) => {
        setBoard(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchBoard();
  }, [boardId, refreshTrigger]);

  // Fetch card details if activeCardId changes
  const fetchCardDetails = () => {
    if (!activeCardId) {
      setActiveCard(null);
      return;
    }
    setCardModalLoading(true);
    fetch(`/api/cards/${activeCardId}`)
      .then((res) => res.json())
      .then((data) => {
        setActiveCard(data);
        setCardDescInput(data.description || "");
        setCardModalLoading(false);
      })
      .catch((e) => {
        console.error(e);
        setCardModalLoading(false);
      });
  };

  useEffect(() => {
    fetchCardDetails();
  }, [activeCardId]);

  // Server-Sent Events listener for real-time collaboration
  useEffect(() => {
    if (!boardId) return;

    const eventSource = new EventSource("/api/sse");

    eventSource.addEventListener("BOARD_MUTATED", (e: MessageEvent) => {
      try {
        const payload = JSON.parse(e.data);
        if (payload.boardId === boardId) {
          fetchBoard();
          if (activeCardId && payload.cardId === activeCardId) {
            fetchCardDetails();
          }
        }
      } catch (err) {
        console.error("SSE parse error", err);
      }
    });

    return () => {
      eventSource.close();
    };
  }, [boardId, activeCardId]);

  // Reordering calculations
  const getNewPosition = (items: any[], index: number) => {
    if (items.length === 0) return 1000;
    if (index === 0) return items[0].position / 2;
    if (index >= items.length) return items[items.length - 1].position + 1000;
    return (items[index - 1].position + items[index].position) / 2;
  };

  const handleDragEnd = async (result: DropResult) => {
    const { source, destination, type } = result;
    if (!destination) return;

    // 1. Reordering Lists
    if (type === "COLUMN") {
      const reorderedLists: any[] = Array.from(board.lists);
      const [removed] = reorderedLists.splice(source.index, 1);
      reorderedLists.splice(destination.index, 0, removed);

      const newPos = getNewPosition(reorderedLists.filter((_, idx) => idx !== destination.index), destination.index);
      removed.position = newPos;
      setBoard({ ...board, lists: reorderedLists.sort((a: any, b: any) => a.position - b.position) });

      const listsPayload = reorderedLists.map((l: any) => ({
        id: l.id,
        position: l.position,
      }));
      await fetch(`/api/boards/${boardId}/reorder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lists: listsPayload }),
      });
      return;
    }

    // 2. Reordering Cards
    if (type === "CARD") {
      const sourceList = board.lists.find((l: any) => l.id === source.droppableId);
      const destList = board.lists.find((l: any) => l.id === destination.droppableId);
      if (!sourceList || !destList) return;

      const sourceCards: any[] = Array.from(sourceList.cards || []);
      const destCards: any[] = source.droppableId === destination.droppableId ? sourceCards : Array.from(destList.cards || []);

      const [movedCard] = sourceCards.splice(source.index, 1);
      
      let newPosition = 1000;
      if (source.droppableId === destination.droppableId) {
        sourceCards.splice(destination.index, 0, movedCard);
        newPosition = getNewPosition(sourceCards.filter((c: any) => c.id !== movedCard.id), destination.index);
        movedCard.position = newPosition;
        sourceList.cards = sourceCards;
      } else {
        destCards.splice(destination.index, 0, movedCard);
        newPosition = getNewPosition(destCards.filter((c: any) => c.id !== movedCard.id), destination.index);
        movedCard.position = newPosition;
        movedCard.listId = destList.id;
        sourceList.cards = sourceCards;
        destList.cards = destCards;
      }

      setBoard({ ...board });

      await fetch("/api/cards/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          boardId,
          cards: [
            { id: movedCard.id, position: newPosition, listId: destList.id },
          ],
        }),
      });
    }
  };

  const handleAddList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListTitle.trim()) return;

    const nextPos = board.lists.length > 0 ? board.lists[board.lists.length - 1].position + 1000 : 1000;
    try {
      const res = await fetch("/api/lists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boardId, title: newListTitle, position: nextPos }),
      });
      if (res.ok) {
        setNewListTitle("");
        setShowAddList(false);
        fetchBoard();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteList = async (listId: string) => {
    try {
      const res = await fetch(`/api/lists/${listId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boardId }),
      });
      if (res.ok) {
        fetchBoard();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddCard = async (listId: string) => {
    if (!newCardTitle.trim()) return;

    const list = board.lists.find((l: any) => l.id === listId);
    const nextPos = list?.cards && list.cards.length > 0 ? list.cards[list.cards.length - 1].position + 1000 : 1000;

    try {
      const res = await fetch("/api/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listId, title: newCardTitle, position: nextPos, boardId }),
      });
      if (res.ok) {
        setNewCardTitle("");
        setAddingCardToListId(null);
        fetchBoard();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const updateCardDetails = async (updates: any) => {
    try {
      const res = await fetch(`/api/cards/${activeCardId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boardId, ...updates }),
      });
      if (res.ok) {
        fetchCardDetails();
        fetchBoard();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      const res = await fetch(`/api/cards/${activeCardId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boardId, content: newComment }),
      });
      if (res.ok) {
        setNewComment("");
        fetchCardDetails();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      const res = await fetch(`/api/cards/${activeCardId}/comments`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boardId, commentId }),
      });
      if (res.ok) {
        fetchCardDetails();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChecklistTitle.trim()) return;

    const nextPos = activeCard.checklist?.length > 0 ? activeCard.checklist[activeCard.checklist.length - 1].position + 1000 : 1000;
    try {
      const res = await fetch(`/api/cards/${activeCardId}/checklist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boardId, title: newChecklistTitle, position: nextPos }),
      });
      if (res.ok) {
        setNewChecklistTitle("");
        fetchCardDetails();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleChecklist = async (itemId: string, completed: boolean) => {
    try {
      const res = await fetch(`/api/cards/${activeCardId}/checklist`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boardId, itemId, completed }),
      });
      if (res.ok) {
        fetchCardDetails();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteChecklistItem = async (itemId: string) => {
    try {
      const res = await fetch(`/api/cards/${activeCardId}/checklist`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boardId, itemId }),
      });
      if (res.ok) {
        fetchCardDetails();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddAttachment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAttachName.trim() || !newAttachUrl.trim()) return;

    try {
      const res = await fetch(`/api/cards/${activeCardId}/attachments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boardId, filename: newAttachName, url: newAttachUrl }),
      });
      if (res.ok) {
        setNewAttachName("");
        setNewAttachUrl("");
        fetchCardDetails();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteAttachment = async (attachmentId: string) => {
    try {
      const res = await fetch(`/api/cards/${activeCardId}/attachments`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boardId, attachmentId }),
      });
      if (res.ok) {
        fetchCardDetails();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleLabel = (label: string) => {
    const currentLabels = activeCard.labels || [];
    const updated = currentLabels.includes(label)
      ? currentLabels.filter((l: string) => l !== label)
      : [...currentLabels, label];
    updateCardDetails({ labels: updated });
  };

  const handleToggleMember = (memberId: string) => {
    const currentMembers = activeCard.memberIds || [];
    const updated = currentMembers.includes(memberId)
      ? currentMembers.filter((m: string) => m !== memberId)
      : [...currentMembers, memberId];
    updateCardDetails({ memberIds: updated });
  };

  const handleDeleteCard = async () => {
    if (!window.confirm("Delete this card permanently?")) return;
    try {
      const res = await fetch(`/api/cards/${activeCardId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ boardId }),
      });
      if (res.ok) {
        setActiveCardId(null);
        fetchBoard();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Helper to map Kanban column titles to semantic status borders
  const getStatusClass = (title = "") => {
    const t = title.toLowerCase();
    if (t.includes("todo") || t.includes("backlog")) return "status-bar-todo";
    if (t.includes("doing") || t.includes("progress")) return "status-bar-inprogress";
    if (t.includes("testing") || t.includes("review")) return "status-bar-testing";
    if (t.includes("done") || t.includes("completed")) return "status-bar-completed";
    if (t.includes("blocked")) return "status-bar-blocked";
    return "status-bar-todo";
  };

  if (loading || !mounted) {
    return (
      <div className="flex h-screen bg-background">
        <WorkspaceSidebar />
        <div className="flex-1 flex flex-col">
          <TopBar />
          <div className="flex-1 p-8 flex items-center justify-center font-mono text-xs">
            Loading Kanban Engine...
          </div>
        </div>
      </div>
    );
  }

  if (!board) {
    return (
      <div className="flex h-screen bg-background items-center justify-center">
        <div className="text-center p-8 bg-surface brutalist-border brutalist-shadow-md rounded-lg">
          <h2 className="font-display font-black text-2xl mb-2">BOARD NOT FOUND</h2>
          <Link href={`/workspaces/${workspaceId}`} className="brutalist-btn brutalist-btn-primary mt-4">
            Back Workspace
          </Link>
        </div>
      </div>
    );
  }

  const availableLabels = ["Bug", "Feature", "Urgent", "Research"];
  const labelColors: Record<string, string> = {
    Bug: "bg-danger-accent/10 text-danger-accent border-danger-accent/30",
    Feature: "bg-success-accent/10 text-success-accent border-success-accent/30",
    Urgent: "bg-warning-accent/10 text-warning-accent border-warning-accent/30",
    Research: "bg-info-accent/10 text-info-accent border-info-accent/30",
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <WorkspaceSidebar />
      <div className="flex-1 flex flex-col min-w-0 bg-surface">
        <TopBar />

        {/* Board Header & Tab View Selector (Future features reservation) */}
        <div className="h-14 border-b-2 border-border-dark bg-card-bg px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <Link
              href={`/workspaces/${workspaceId}`}
              className="p-1 hover:bg-background border border-border-dark rounded"
              title="Back to Workspace"
            >
              <ChevronLeft className="h-4 w-4" />
            </Link>
            <h1 className="font-display font-black text-xl uppercase tracking-tight flex items-center gap-3">
              {board.title}
              <span
                className="w-3.5 h-3.5 rounded border border-border-dark inline-block"
                style={{ backgroundColor: board.background }}
              />
            </h1>
          </div>

          {/* Reserved Space for Tab Views */}
          <div className="flex items-center gap-1.5 border border-border-dark p-0.5 rounded bg-background">
            <button
              onClick={() => setActiveTab("kanban")}
              className={`px-3 py-1 text-[10px] font-mono font-bold uppercase rounded flex items-center gap-1 transition-all ${
                activeTab === "kanban" ? "bg-[#1F1F1F] text-white border-border-dark" : "hover:bg-card-bg text-secondary-text"
              }`}
            >
              <Layers className="h-3 w-3" /> Kanban
            </button>
            <button
              onClick={() => setActiveTab("list")}
              className={`px-3 py-1 text-[10px] font-mono font-bold uppercase rounded flex items-center gap-1 transition-all ${
                activeTab === "list" ? "bg-[#1F1F1F] text-white border-border-dark" : "hover:bg-card-bg text-secondary-text"
              }`}
            >
              List <span className="text-[7px] border border-border-dark px-1 py-0 bg-card-bg text-secondary-text">Soon</span>
            </button>
            <button
              onClick={() => setActiveTab("calendar")}
              className={`px-3 py-1 text-[10px] font-mono font-bold uppercase rounded flex items-center gap-1 transition-all ${
                activeTab === "calendar" ? "bg-[#1F1F1F] text-white border-border-dark" : "hover:bg-card-bg text-secondary-text"
              }`}
            >
              <CalendarDays className="h-3 w-3" /> Calendar <span className="text-[7px] border border-border-dark px-1 py-0 bg-card-bg text-secondary-text">Soon</span>
            </button>
          </div>
        </div>

        {/* View render: If user clicked calendar/list tabs, show placeholder screen */}
        {activeTab !== "kanban" ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-background/40">
            <CalendarDays className="h-12 w-12 text-secondary-text mb-4 animate-pulse" />
            <h3 className="font-display font-black text-2xl uppercase tracking-tight">Reserved Design Space</h3>
            <p className="text-xs text-secondary-text max-w-sm mt-1.5 font-mono">
              The {activeTab} view is planned for v2.2. Standard Kanban boards remain the primary engine in this version.
            </p>
            <button
              onClick={() => setActiveTab("kanban")}
              className="brutalist-btn brutalist-btn-primary text-xs mt-4"
            >
              Return Kanban Board
            </button>
          </div>
        ) : (
          /* Kanban DragDropContext Container - Responsive (Flows vertical on mobile, horizontal on desktop) */
          <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="board" type="COLUMN" direction="horizontal">
              {(provided) => (
                <main
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className="flex-1 overflow-y-auto md:overflow-y-hidden overflow-x-auto p-6 flex flex-col md:flex-row gap-6 items-start h-full"
                >
                  {board.lists.map((list: any, index: number) => (
                    <Draggable key={list.id} draggableId={list.id} index={index}>
                      {(providedDraggable, snapshot) => (
                        <section
                          ref={providedDraggable.innerRef}
                          {...providedDraggable.draggableProps}
                          className={`w-full md:w-72 bg-card-bg brutalist-border rounded-lg shrink-0 flex flex-col max-h-[80vh] transition-all duration-150 ${
                            snapshot.isDragging ? "rotate-2 border-4 brutalist-shadow-md scale-95" : "brutalist-shadow-sm"
                          }`}
                        >
                          {/* List Header with Kanban Status accent top border */}
                          <div
                            {...providedDraggable.dragHandleProps}
                            className={`p-3 border-b-2 border-border-dark flex items-center justify-between bg-background/50 cursor-grab active:cursor-grabbing rounded-t-lg ${getStatusClass(
                              list.title
                            )}`}
                          >
                            <h2 className="font-mono font-black text-xs uppercase tracking-wider truncate max-w-[180px]">
                              {list.title}
                            </h2>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-mono font-bold bg-card-bg border border-border-dark px-1.5 py-0.5 rounded">
                                {list.cards?.length || 0}
                              </span>
                              <button
                                onClick={() => handleDeleteList(list.id)}
                                className="p-1 hover:bg-card-bg border border-transparent hover:border-border-dark rounded text-danger-accent transition-colors"
                                title="Delete List"
                              >
                                <Trash className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* List Cards Droppable Area */}
                          <Droppable droppableId={list.id} type="CARD">
                            {(providedCards) => (
                              <div
                                ref={providedCards.innerRef}
                                {...providedCards.droppableProps}
                                className="flex-1 overflow-y-auto p-3 space-y-3 min-h-[80px]"
                              >
                                {list.cards?.map((card: any, cardIndex: number) => (
                                  <Draggable key={card.id} draggableId={card.id} index={cardIndex}>
                                    {(providedCard, snapshotCard) => (
                                      <div
                                        ref={providedCard.innerRef}
                                        {...providedCard.draggableProps}
                                        {...providedCard.dragHandleProps}
                                        onClick={() => setActiveCardId(card.id)}
                                        className={`bg-card-bg brutalist-border p-4 rounded-md cursor-pointer transition-all duration-150 ${
                                          snapshotCard.isDragging
                                            ? "rotate-2 border-4 brutalist-shadow-md scale-[1.03]"
                                            : "hover:translate-y-[-2px] hover:shadow-[0_2px_0_0_#1F1F1F]"
                                        }`}
                                      >
                                        {/* Tags */}
                                        {card.labels && card.labels.length > 0 && (
                                          <div className="flex flex-wrap gap-1 mb-2">
                                            {card.labels.map((l: string) => (
                                              <span
                                                key={l}
                                                className={`text-[8.5px] font-mono font-extrabold uppercase border px-1.5 py-0.5 rounded-full ${
                                                  labelColors[l] || "bg-background text-foreground border-border-dark"
                                                }`}
                                              >
                                                {l}
                                              </span>
                                            ))}
                                          </div>
                                        )}

                                        <h3 className="font-sans font-bold text-xs leading-snug text-foreground">
                                          {card.title}
                                        </h3>

                                        {/* Card metadata summary */}
                                        <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-border-dark/10 text-[9px] font-mono text-secondary-text">
                                          <div className="flex items-center gap-2">
                                            {card.dueDate && (
                                              <span
                                                className={`flex items-center gap-0.5 font-bold ${
                                                  new Date(card.dueDate).getTime() < Date.now()
                                                    ? "text-danger-accent"
                                                    : ""
                                                }`}
                                              >
                                                <Calendar className="h-3 w-3" />
                                                {new Date(card.dueDate).toLocaleDateString([], {
                                                  month: "short",
                                                  day: "numeric",
                                                })}
                                              </span>
                                            )}
                                          </div>

                                          <div className="flex gap-2">
                                            {card.checklist && card.checklist.length > 0 && (
                                              <span className="flex items-center gap-0.5">
                                                <CheckSquare className="h-3 w-3" />
                                                {card.checklist.filter((c: any) => c.completed).length}/
                                                {card.checklist.length}
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  </Draggable>
                                ))}
                                {providedCards.placeholder}
                              </div>
                            )}
                          </Droppable>

                          {/* Add Card Actions */}
                          <div className="p-3 border-t-2 border-border-dark bg-background/30 mt-auto rounded-b-lg">
                            {addingCardToListId === list.id ? (
                              <div className="space-y-2">
                                <input
                                  type="text"
                                  autoFocus
                                  value={newCardTitle}
                                  onChange={(e) => setNewCardTitle(e.target.value)}
                                  placeholder="Task title..."
                                  className="w-full brutalist-input text-xs py-1.5 focus-ring"
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") handleAddCard(list.id);
                                    if (e.key === "Escape") setAddingCardToListId(null);
                                  }}
                                />
                                <div className="flex gap-1.5 justify-end">
                                  <button
                                    onClick={() => setAddingCardToListId(null)}
                                    className="brutalist-btn brutalist-btn-secondary text-[9px] py-1 px-2.5"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    onClick={() => handleAddCard(list.id)}
                                    className="brutalist-btn brutalist-btn-primary text-[9px] py-1 px-2.5"
                                  >
                                    Add
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button
                                onClick={() => {
                                  setNewCardTitle("");
                                  setAddingCardToListId(list.id);
                                }}
                                className="w-full text-xs brutalist-btn brutalist-btn-secondary py-1"
                              >
                                <Plus className="h-3.5 w-3.5" /> Add Task
                              </button>
                            )}
                          </div>
                        </section>
                      )}
                    </Draggable>
                  ))}

                  {provided.placeholder}

                  {/* Add Column column list panel */}
                  <div className="w-full md:w-72 shrink-0 pb-6 md:pb-0">
                    {showAddList ? (
                      <form
                        onSubmit={handleAddList}
                        className="bg-card-bg brutalist-border brutalist-shadow-sm p-4 rounded-lg space-y-3"
                      >
                        <input
                          type="text"
                          autoFocus
                          required
                          value={newListTitle}
                          onChange={(e) => setNewListTitle(e.target.value)}
                          placeholder="Column title (e.g. Testing)"
                          className="w-full brutalist-input text-xs focus-ring"
                        />
                        <div className="flex gap-1.5 justify-end">
                          <button
                            type="button"
                            onClick={() => setShowAddList(false)}
                            className="brutalist-btn brutalist-btn-secondary text-[9px] py-1 px-2.5"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="brutalist-btn brutalist-btn-primary text-[9px] py-1 px-2.5"
                          >
                            Add Column
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        onClick={() => setShowAddList(true)}
                        className="w-full brutalist-btn brutalist-btn-secondary text-xs justify-start border-dashed py-3"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Column
                      </button>
                    )}
                  </div>
                </main>
              )}
            </Droppable>
          </DragDropContext>
        )}

        {/* Card Detail Modal */}
        {activeCardId && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
            <div className="bg-card-bg brutalist-border brutalist-shadow-lg w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col relative rounded-lg">
              
              {/* Modal Header */}
              <div className="p-4 border-b-2 border-border-dark bg-background flex justify-between items-center shrink-0">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-secondary-text">
                  Card Record Info
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleDeleteCard}
                    className="p-1.5 border border-border-dark rounded hover:bg-danger-accent/10 text-danger-accent"
                    title="Delete Card"
                  >
                    <Trash className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setActiveCardId(null)}
                    className="p-1.5 border border-border-dark rounded hover:bg-background"
                    title="Close"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {cardModalLoading || !activeCard ? (
                <div className="p-12 text-center font-mono text-xs flex-1">
                  Loading Card Records...
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-3 gap-6 font-sans">
                  
                  {/* Left Column: Title, Description, Checklists, Comments, Audit trail */}
                  <div className="md:col-span-2 space-y-6">
                    {/* Card Title */}
                    <div>
                      <input
                        type="text"
                        defaultValue={activeCard.title}
                        onBlur={(e) => {
                          if (e.target.value.trim() && e.target.value !== activeCard.title) {
                            updateCardDetails({ title: e.target.value });
                          }
                        }}
                        className="w-full font-display font-black text-2xl uppercase tracking-tight border-b border-transparent hover:border-border-dark focus:border-border-dark px-1 py-0.5 outline-none rounded bg-transparent focus-ring"
                      />
                    </div>

                    {/* Card Description */}
                    <div className="space-y-2">
                      <h4 className="font-mono text-[10px] font-bold uppercase tracking-wider text-secondary-text">
                        Description
                      </h4>
                      {isEditingCardDesc ? (
                        <div className="space-y-2">
                          <textarea
                            value={cardDescInput}
                            onChange={(e) => setCardDescInput(e.target.value)}
                            placeholder="Add clear specifications, goals, or code pointers..."
                            className="w-full brutalist-input text-xs resize-none h-24 focus-ring"
                          />
                          <div className="flex gap-1.5 justify-end">
                            <button
                              onClick={() => setIsEditingCardDesc(false)}
                              className="brutalist-btn brutalist-btn-secondary text-[9px] py-1 px-2.5"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => {
                                updateCardDetails({ description: cardDescInput });
                                setIsEditingCardDesc(false);
                              }}
                              className="brutalist-btn brutalist-btn-primary text-[9px] py-1 px-2.5"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          onClick={() => setIsEditingCardDesc(true)}
                          className="p-3 border border-border-dark rounded-md min-h-[50px] bg-background hover:bg-surface cursor-pointer text-xs"
                        >
                          {activeCard.description || (
                            <span className="text-secondary-text italic">No description provided. Click to add details.</span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Checklist Subtask Section */}
                    <div className="space-y-3">
                      <h4 className="font-mono text-[10px] font-bold uppercase tracking-wider text-secondary-text">
                        Checklist Subtasks
                      </h4>

                      {/* Item list */}
                      <div className="space-y-1.5">
                        {activeCard.checklist?.map((item: any) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between border border-border-dark p-2.5 bg-background rounded-md"
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={item.completed}
                                onChange={(e) => handleToggleChecklist(item.id, e.target.checked)}
                                className="w-4 h-4 rounded border-border-dark focus-ring"
                              />
                              <span className={`text-xs ${item.completed ? "line-through text-secondary-text" : "font-semibold"}`}>
                                {item.title}
                              </span>
                            </div>
                            <button
                              onClick={() => handleDeleteChecklistItem(item.id)}
                              className="text-danger-accent hover:bg-danger-accent/10 border border-transparent hover:border-danger-accent rounded p-0.5 transition-all"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>

                      {/* Add checklist item */}
                      <form onSubmit={handleAddChecklist} className="flex gap-2">
                        <input
                          type="text"
                          required
                          value={newChecklistTitle}
                          onChange={(e) => setNewChecklistTitle(e.target.value)}
                          placeholder="Add new subtask item..."
                          className="flex-1 brutalist-input text-xs py-1 focus-ring"
                        />
                        <button type="submit" className="brutalist-btn brutalist-btn-primary text-xs py-1 px-3">
                          Add
                        </button>
                      </form>
                    </div>

                    {/* Comments Feed */}
                    <div className="space-y-4">
                      <h4 className="font-mono text-[10px] font-bold uppercase tracking-wider text-secondary-text border-b border-border-dark/20 pb-1.5 flex items-center gap-1.5">
                        <MessageSquare className="h-3.5 w-3.5" /> Comments
                      </h4>

                      {/* Comments list */}
                      <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
                        {activeCard.comments?.map((comment: any) => (
                          <div key={comment.id} className="border border-border-dark p-3 bg-background rounded-md text-xs">
                            <div className="flex justify-between items-start">
                              <span className="font-bold text-foreground">
                                {comment.userId === "60c72b2f9b1d8e25a8e3d001" ? "Tony Stark" : comment.userId === "60c72b2f9b1d8e25a8e3d002" ? "Bruce Banner" : "Natasha Romanoff"}
                              </span>
                              <div className="flex items-center gap-2 text-[9px] font-mono text-secondary-text">
                                <span>{new Date(comment.createdAt).toLocaleString()}</span>
                                <button
                                  onClick={() => handleDeleteComment(comment.id)}
                                  className="text-danger-accent border border-transparent hover:border-danger-accent hover:bg-danger-accent/10 p-0.5 rounded transition-all"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                            <p className="mt-1.5 text-foreground leading-relaxed">{comment.content}</p>
                          </div>
                        ))}
                      </div>

                      {/* Comment Form */}
                      <form onSubmit={handleAddComment} className="flex gap-2">
                        <input
                          type="text"
                          required
                          value={newComment}
                          onChange={(e) => setNewComment(e.target.value)}
                          placeholder="Type comment..."
                          className="flex-1 brutalist-input text-xs py-1.5 focus-ring"
                        />
                        <button type="submit" className="brutalist-btn brutalist-btn-primary text-xs py-1.5 px-3">
                          Send
                        </button>
                      </form>
                    </div>

                    {/* Audit trail activity log */}
                    <div className="space-y-2.5">
                      <h4 className="font-mono text-[10px] font-bold uppercase tracking-wider text-secondary-text">
                        Audit Activity Feed
                      </h4>
                      <div className="max-h-32 overflow-y-auto font-mono text-[9px] border border-border-dark/20 p-2.5 bg-background rounded-md divide-y divide-border-dark/5 space-y-1 pr-1">
                        {activeCard.activities?.map((act: any) => (
                          <div key={act.id} className="py-1.5 flex justify-between gap-2 text-secondary-text">
                            <div>
                              <strong className="text-foreground">
                                {act.userId === "60c72b2f9b1d8e25a8e3d001" ? "Tony Stark" : act.userId === "60c72b2f9b1d8e25a8e3d002" ? "Bruce Banner" : "Natasha Romanoff"}
                              </strong>{" "}
                              {act.action} task ({act.metadata && JSON.stringify(JSON.parse(act.metadata))})
                            </div>
                            <span>
                              {new Date(act.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Metadata details, dates, tags, and assignments */}
                  <div className="space-y-6 relative p-4 bg-surface brutalist-border rounded-lg overflow-hidden shrink-0">
                    <DotMatrixBackground />
                    {/* Due Date panel */}
                    <div className="bg-background border-2 border-border-dark p-4 rounded-lg brutalist-shadow-sm space-y-2 relative z-10">
                      <h4 className="font-mono text-[10px] font-bold uppercase tracking-wider text-secondary-text">
                        Due Date Selection
                      </h4>
                      <input
                        type="date"
                        value={activeCard.dueDate ? new Date(activeCard.dueDate).toISOString().substring(0, 10) : ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateCardDetails({ dueDate: val ? new Date(val).toISOString() : null });
                        }}
                        className="w-full brutalist-input text-xs focus-ring"
                      />
                    </div>

                    {/* Labels Panel */}
                    <div className="bg-background border-2 border-border-dark p-4 rounded-lg brutalist-shadow-sm space-y-3 relative z-10">
                      <h4 className="font-mono text-[10px] font-bold uppercase tracking-wider text-secondary-text">
                        Assign Labels
                      </h4>
                      <div className="flex flex-col gap-1.5">
                        {availableLabels.map((label) => {
                          const hasLabel = activeCard.labels?.includes(label);
                          return (
                            <button
                              key={label}
                              type="button"
                              onClick={() => handleToggleLabel(label)}
                              className={`w-full flex items-center justify-between border-2 border-border-dark px-2.5 py-1 text-xs font-bold rounded-md text-left transition-all ${
                                hasLabel ? labelColors[label] + " border-current" : "bg-card-bg text-foreground hover:translate-y-[-1px]"
                              }`}
                            >
                              <span>{label}</span>
                              {hasLabel && <CheckSquare className="h-3.5 w-3.5" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Member Assignment Panel */}
                    <div className="bg-background border-2 border-border-dark p-4 rounded-lg brutalist-shadow-sm space-y-3 relative z-10">
                      <h4 className="font-mono text-[10px] font-bold uppercase tracking-wider text-secondary-text">
                        Task Assignments
                      </h4>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                        {board.workspace?.members?.map((member: any) => {
                          const isAssigned = activeCard.memberIds?.includes(member.id);
                          return (
                            <button
                              key={member.id}
                              type="button"
                              onClick={() => handleToggleMember(member.id)}
                              className={`w-full flex items-center justify-between border border-border-dark p-1.5 text-xs rounded transition-all ${
                                isAssigned ? "bg-[#1F1F1F] text-white font-bold" : "bg-card-bg hover:bg-background text-foreground"
                              }`}
                            >
                              <div className="flex items-center gap-1.5">
                                {member.image && (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={member.image}
                                    alt={member.name}
                                    className="w-4 h-4 rounded-full border border-border-dark"
                                  />
                                )}
                                <span className="truncate">{member.name}</span>
                              </div>
                              {isAssigned && <CheckSquare className="h-3.5 w-3.5" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Attachments Panel */}
                    <div className="bg-background border-2 border-border-dark p-4 rounded-lg brutalist-shadow-sm space-y-3 relative z-10">
                      <h4 className="font-mono text-[10px] font-bold uppercase tracking-wider text-secondary-text flex items-center gap-1">
                        <Paperclip className="h-3.5 w-3.5" /> Attachments
                      </h4>

                      <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                        {activeCard.attachments?.map((att: any) => (
                          <div
                            key={att.id}
                            className="flex items-center justify-between border border-border-dark p-1.5 bg-card-bg rounded text-[11px]"
                          >
                            <a
                              href={att.url}
                              target="_blank"
                              rel="noreferrer"
                              className="truncate underline text-primary-accent font-bold max-w-[130px]"
                            >
                              {att.filename}
                            </a>
                            <button
                              onClick={() => handleDeleteAttachment(att.id)}
                              className="text-danger-accent hover:bg-danger-accent/10 border border-transparent hover:border-danger-accent rounded p-0.5 transition-all"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>

                      <form onSubmit={handleAddAttachment} className="space-y-2 pt-2 border-t border-border-dark/10">
                        <input
                          type="text"
                          required
                          value={newAttachName}
                          onChange={(e) => setNewAttachName(e.target.value)}
                          placeholder="Filename (e.g. specs.pdf)"
                          className="w-full brutalist-input brutalist-input-sm text-[11px] focus-ring"
                        />
                        <input
                          type="text"
                          required
                          value={newAttachUrl}
                          onChange={(e) => setNewAttachUrl(e.target.value)}
                          placeholder="URL link..."
                          className="w-full brutalist-input brutalist-input-sm text-[11px] focus-ring"
                        />
                        <button type="submit" className="w-full brutalist-btn brutalist-btn-primary text-[10px] py-1">
                          Attach Resource
                        </button>
                      </form>
                    </div>

                    {/* AI Feature Panel (Reserved Future Feature) */}
                    <div className="bg-background border-2 border-border-dark p-4 rounded-lg brutalist-shadow-sm space-y-2 relative z-10">
                      <h4 className="font-mono text-[10px] font-bold uppercase tracking-wider text-secondary-text flex items-center gap-1 text-primary-accent">
                        <Sparkles className="h-3.5 w-3.5 text-primary-accent" /> AI Operations
                      </h4>
                      <button
                        type="button"
                        onClick={() => alert("AI Sprint Planning features are reserved for future release.")}
                        className="w-full brutalist-btn brutalist-btn-secondary text-[11px] py-1.5 justify-start text-secondary-text gap-1"
                      >
                        <span className="text-[8px] font-mono border border-primary-accent text-primary-accent px-1 rounded font-bold uppercase shrink-0">
                          AI
                        </span>
                        Estimate Effort & Subtasks
                      </button>
                    </div>

                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
