"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Loader2, Trash2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { updateAssignmentStatus } from "@/app/actions/update-assignment-status"
import { deleteAssignment } from "@/app/actions/delete-assignment"

interface DisasterClientProps {
  disasterId: string
  currentUserId: string
}

export function DisasterAssignmentClient({ disasterId, currentUserId }: DisasterClientProps) {
  const [assigning, setAssigning] = useState(false)
  const [isAssigned, setIsAssigned] = useState(false)
  const [assignmentId, setAssignmentId] = useState<string | null>(null)
  const [assignmentStatus, setAssignmentStatus] = useState<string>("pending")
  const [statusUpdating, setStatusUpdating] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const checkAssignment = async () => {
      const supabase = createClient()
      const { data: assignment } = await supabase
        .from("assignments")
        .select("id, status")
        .eq("disaster_report_id", disasterId)
        .eq("volunteer_id", currentUserId)
        .single()

      if (assignment) {
        setIsAssigned(true)
        setAssignmentId(assignment.id)
        setAssignmentStatus(assignment.status)
      }
    }

    checkAssignment()
  }, [disasterId, currentUserId])

  useEffect(() => {
    if (!assignmentId) return

    const interval = setInterval(async () => {
      const supabase = createClient()
      const { data: assignment } = await supabase.from("assignments").select("status").eq("id", assignmentId).single()

      if (assignment) {
        setAssignmentStatus(assignment.status)
      }
    }, 2000)

    return () => clearInterval(interval)
  }, [assignmentId])

  const handleAssign = async () => {
    setAssigning(true)
    const supabase = createClient()

    try {
      const { data: volunteerExists } = await supabase.from("volunteers").select("id").eq("id", currentUserId).single()

      if (!volunteerExists) {
        alert("Your volunteer profile is not set up yet. Please ensure you're fully signed up.")
        return
      }

      const { data: existingAssignment } = await supabase
        .from("assignments")
        .select("id")
        .eq("disaster_report_id", disasterId)
        .eq("volunteer_id", currentUserId)
        .single()

      if (existingAssignment) {
        alert("You are already assigned to this disaster!")
        setIsAssigned(true)
        return
      }

      const { data: newAssignment, error } = await supabase
        .from("assignments")
        .insert({
          disaster_report_id: disasterId,
          volunteer_id: currentUserId,
          status: "pending",
        })
        .select()

      if (error) throw error

      if (newAssignment && newAssignment.length > 0) {
        setAssignmentId(newAssignment[0].id)
        setAssignmentStatus("pending")
        setIsAssigned(true)
        alert("You have been successfully assigned to this disaster!")
      }
    } catch (error) {
      console.error("Error assigning:", error)
      alert("Failed to assign. Please try again.")
    } finally {
      setAssigning(false)
    }
  }

  const handleStatusChange = async (newStatus: string) => {
    if (!assignmentId) return

    setStatusUpdating(true)
    try {
      await updateAssignmentStatus(assignmentId, newStatus)
      setAssignmentStatus(newStatus)
      alert(`Status updated to ${newStatus}!`)
    } catch (error) {
      console.error("Error updating status:", error)
      alert("Failed to update status. Please try again.")
    } finally {
      setStatusUpdating(false)
    }
  }

  const handleDelete = async () => {
    if (!assignmentId || !confirm("Are you sure you want to remove yourself from this assignment?")) return

    setDeleting(true)
    try {
      await deleteAssignment(assignmentId)
      setIsAssigned(false)
      setAssignmentId(null)
      setAssignmentStatus("pending")
      alert("You have been removed from this assignment.")
    } catch (error) {
      console.error("Error deleting assignment:", error)
      alert("Failed to remove assignment. Please try again.")
    } finally {
      setDeleting(false)
    }
  }

  if (!isAssigned) {
    return (
      <Button onClick={handleAssign} disabled={assigning} className="w-full bg-primary hover:bg-primary/90">
        {assigning ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Assigning...
          </>
        ) : (
          "Assign to Me"
        )}
      </Button>
    )
  }

  return (
    <>
      <div className="space-y-3">
        <label className="text-sm font-medium text-foreground">Assignment Status</label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {["pending", "in_progress", "closed", "resolved"].map((status) => (
            <Button
              key={status}
              onClick={() => handleStatusChange(status)}
              disabled={statusUpdating}
              variant={assignmentStatus === status ? "default" : "outline"}
              className={assignmentStatus === status ? "bg-primary" : "border-border"}
            >
              {status.replace("_", " ")}
            </Button>
          ))}
        </div>
      </div>

      <Button onClick={handleDelete} disabled={deleting} variant="destructive" className="w-full mt-4">
        {deleting ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Removing...
          </>
        ) : (
          <>
            <Trash2 className="w-4 h-4 mr-2" />
            Remove Assignment
          </>
        )}
      </Button>
    </>
  )
}
