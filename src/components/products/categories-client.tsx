"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Edit2, FolderKanban, Loader2, Plus, Trash2 } from "lucide-react";
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from "@/features/products/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Category } from "@/types/database";

export function CategoriesClient({
  initialCategories,
}: {
  initialCategories: Category[];
}) {
  const t = useTranslations("categories");
  const tCommon = useTranslations("common");
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#6366f1");
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setColor("#6366f1");
    setOpen(true);
  };

  const openEdit = (c: Category) => {
    setEditing(c);
    setName(c.name);
    setDescription(c.description ?? "");
    setColor(c.color ?? "#6366f1");
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = editing
      ? await updateCategoryAction(editing.id, { name, description, color })
      : await createCategoryAction({ name, description, color });
    setSaving(false);

    if (!res.success || !res.data) {
      toast.error(res.error || "Failed to save category");
      return;
    }

    if (editing) {
      setCategories((prev) =>
        prev.map((c) => (c.id === res.data!.id ? res.data! : c))
      );
      toast.success("Category updated");
    } else {
      setCategories((prev) => [...prev, res.data!]);
      toast.success("Category created");
    }
    setOpen(false);
    router.refresh();
  };

  const handleDelete = async (c: Category) => {
    if (!window.confirm(`${tCommon("confirmDelete")} (${c.name})`)) return;
    const res = await deleteCategoryAction(c.id);
    if (!res.success) {
      toast.error(res.error || "Delete failed");
      return;
    }
    setCategories((prev) => prev.filter((item) => item.id !== c.id));
    toast.success("Category deleted");
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-slate-400">{t("subtitle")}</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          {t("addCategory")}
        </Button>
      </div>

      {categories.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <FolderKanban className="h-10 w-10 text-slate-600" />
            <p className="mt-3 text-sm text-slate-400">{tCommon("noData")}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <Card key={c.id}>
              <CardContent className="flex items-start justify-between gap-3 p-5">
                <div className="flex items-start gap-3">
                  <span
                    className="mt-1 h-4 w-4 shrink-0 rounded-full ring-2 ring-white/20"
                    style={{ backgroundColor: c.color || "#6366f1" }}
                  />
                  <div>
                    <h3 className="font-semibold text-white">{c.name}</h3>
                    {c.description && (
                      <p className="mt-1 text-xs text-slate-400">
                        {c.description}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(c)}>
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(c)}
                  >
                    <Trash2 className="h-4 w-4 text-rose-400" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editing ? t("editCategory") : t("addCategory")}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t("name")} *</Label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Beverages"
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("description")}</Label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Soft drinks, water, juices"
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("color")}</Label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="h-10 w-14 cursor-pointer rounded-lg border border-slate-700 bg-transparent"
                />
                <Input
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {tCommon("cancel")}
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {tCommon("save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
