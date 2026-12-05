import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Check, ChevronLeft, ChevronRight, Clock3, Upload, X } from 'lucide-react'
import { useActivities } from '../../context/ActivityContext'
import type { Activity, ActivityInput, ActivityImage } from '../../services/activityService'

type PendingImage = { file: File; preview: string }
const emptyActivity: ActivityInput = { title: '', category: '', date: '', location: '', description: '' }
const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
const maxImageSize = 5 * 1024 * 1024

export function AddActivity() {
  const pageSize = 10
  const { activities, ready, error, refreshActivities, createActivity, updateActivity, deleteActivity, uploadImage, updateImagePosition, deleteImage } = useActivities()
  const [form, setForm] = useState<ActivityInput>(emptyActivity)
  const [activityId, setActivityId] = useState<number | null>(null)
  const [savedImages, setSavedImages] = useState<ActivityImage[]>([])
  const [pendingImages, setPendingImages] = useState<PendingImage[]>([])
  const previewUrls = useRef(new Set<string>())
  const [feedback, setFeedback] = useState('')
  const [saving, setSaving] = useState(false)
  const [busyImageId, setBusyImageId] = useState<number | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const inputRef = useRef<HTMLInputElement>(null)
  const pageCount = Math.max(1, Math.ceil(activities.length / pageSize))
  const visibleActivities = activities.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  useEffect(() => { if (currentPage > pageCount) setCurrentPage(pageCount) }, [currentPage, pageCount])

  useEffect(() => () => { previewUrls.current.forEach(url => URL.revokeObjectURL(url)) }, [])

  const resetForm = () => {
    previewUrls.current.forEach(url => URL.revokeObjectURL(url))
    previewUrls.current.clear()
    setForm(emptyActivity)
    setActivityId(null)
    setSavedImages([])
    setPendingImages([])
    setFeedback('')
    if (inputRef.current) inputRef.current.value = ''
  }

  const selectActivity = (activity: Activity) => {
    resetForm()
    setActivityId(activity.id)
    setForm({ title: activity.title, category: activity.category, date: activity.date, location: activity.location, description: activity.description })
    setSavedImages(activity.images)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const addImages = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files ?? [])
    event.currentTarget.value = ''
    if (savedImages.length + pendingImages.length + files.length > 3) {
      setFeedback('An activity can have up to 3 images.')
      return
    }
    const invalidType = files.find(file => !allowedImageTypes.has(file.type))
    if (invalidType) {
      setFeedback('Choose JPEG, PNG, or WebP images.')
      return
    }
    const oversized = files.find(file => file.size > maxImageSize)
    if (oversized) {
      setFeedback('Each image must be 5 MB or smaller.')
      return
    }
    const additions = files.map(file => {
      const preview = URL.createObjectURL(file)
      previewUrls.current.add(preview)
      return { file, preview }
    })
    setPendingImages(current => [...current, ...additions])
    setFeedback('')
  }

  const removePendingImage = (preview: string) => {
    URL.revokeObjectURL(preview)
    previewUrls.current.delete(preview)
    setPendingImages(current => current.filter(image => image.preview !== preview))
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (saving) return
    if (!activityId && pendingImages.length === 0) {
      setFeedback('Add at least one image before publishing this activity.')
      return
    }
    setSaving(true)
    setFeedback('')
    try {
      let savedActivity: Activity
      if (activityId === null) {
        savedActivity = await createActivity(form)
        setActivityId(savedActivity.id)
        setSavedImages(savedActivity.images)
      } else {
        await updateActivity(activityId, form)
        savedActivity = activities.find(activity => activity.id === activityId) ?? { ...form, id: activityId, images: savedImages }
      }

      let uploaded = 0
      for (const pending of pendingImages) {
        try {
          const refreshed = await uploadImage(savedActivity.id, pending.file)
          setSavedImages(refreshed.find(activity => activity.id === savedActivity.id)?.images ?? [])
          URL.revokeObjectURL(pending.preview)
          previewUrls.current.delete(pending.preview)
          setPendingImages(current => current.filter(image => image.preview !== pending.preview))
          uploaded += 1
        } catch (issue) {
          setFeedback(issue instanceof Error ? `Activity saved, but an image upload failed: ${issue.message} Remove it or try again.` : 'Activity saved, but an image upload failed. Try again.')
          return
        }
      }

      resetForm()
      setFeedback(uploaded ? 'Activity and images saved.' : 'Activity saved.')
    } catch (issue) {
      setFeedback(issue instanceof Error ? issue.message : 'Could not save this activity. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const removeActivity = async (id: number) => {
    const activity = activities.find(item => item.id === id)
    if (!activity || !window.confirm(`Delete “${activity.title}”? This cannot be undone.`)) return
    setSaving(true)
    try {
      await deleteActivity(id)
      if (activityId === id) resetForm()
      setFeedback('Activity deleted.')
    } catch (issue) {
      setFeedback(issue instanceof Error ? issue.message : 'Could not delete this activity.')
    } finally {
      setSaving(false)
    }
  }

  const removeImage = async (image: ActivityImage) => {
    if (busyImageId !== null) return
    setBusyImageId(image.id)
    setFeedback('')
    try {
      const refreshed = await deleteImage(image.id)
      setSavedImages(refreshed.find(activity => activity.id === activityId)?.images ?? [])
      setFeedback('Image deleted.')
    } catch (issue) {
      setFeedback(issue instanceof Error ? issue.message : 'Could not delete this image.')
    } finally {
      setBusyImageId(null)
    }
  }

  const changeImagePosition = async (image: ActivityImage, position: number) => {
    if (busyImageId !== null || image.position === position) return
    const occupied = savedImages.find(item => item.position === position && item.id !== image.id)
    setBusyImageId(image.id)
    setFeedback('')
    try {
      const refreshedActivities = await updateImagePosition(image.id, position)
      const refreshed = refreshedActivities.find(activity => activity.id === activityId)
      if (refreshed) setSavedImages(refreshed.images)
      setFeedback('Image order updated.')
    } catch (issue) {
      setFeedback(occupied ? `Image ${position + 1} is already occupied. ${issue instanceof Error ? issue.message : 'Choose another position.'} The image order was not changed.` : issue instanceof Error ? `${issue.message} The image order was not changed.` : 'Could not change the image order. The image order was not changed.')
    } finally {
      setBusyImageId(null)
    }
  }

  return <section className="admin-activities" aria-labelledby="admin-activities-title">
    <div className="admin-page-heading"><div className="eyebrow"><span/> ACTIVITY CONTENT</div><h1 id="admin-activities-title">Add an Activity</h1><p>Publish and manage activity stories shown on the public website.</p></div>
    {feedback && <p className="admin-feedback" role="status">{feedback}</p>}
    <form className="stack-form admin-activity-form" onSubmit={submit}>
      <label className="activity-image-upload"><Upload size={18}/> Add images (JPEG, PNG, WebP · up to 5 MB each)<input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={addImages}/><small>{savedImages.length + pendingImages.length}/3 images</small></label>
      {(savedImages.length > 0 || pendingImages.length > 0) && <div className="admin-image-list">{savedImages.map(image => <div className="admin-image-item" key={`saved-${image.id}`}><img src={image.imageUrl} alt={`Saved activity image at position ${image.position + 1}`}/><label>Position<select aria-label={`Position for image ${image.position + 1}`} value={image.position} disabled={busyImageId === image.id} onChange={event => void changeImagePosition(image, Number(event.target.value))}>{[0, 1, 2].map(position => <option key={position} value={position}>Image {position + 1}</option>)}</select></label><button type="button" className="icon-button" disabled={busyImageId === image.id} aria-label="Delete saved image" onClick={() => void removeImage(image)}><X size={16}/></button></div>)}{pendingImages.map((image, index) => <div className="admin-image-item" key={image.preview}><img src={image.preview} alt={`New activity image preview ${index + 1}`}/><small>Ready to upload</small><button type="button" className="icon-button" aria-label={`Remove image preview ${index + 1}`} onClick={() => removePendingImage(image.preview)}><X size={16}/></button></div>)}</div>}
      <div className="form-grid">
        <label>Title<input required value={form.title} onChange={event => setForm(current => ({ ...current, title: event.target.value }))}/></label>
        <label>Category<input required value={form.category} onChange={event => setForm(current => ({ ...current, category: event.target.value }))}/></label>
        <label>Date<input value={form.date} onChange={event => setForm(current => ({ ...current, date: event.target.value }))}/></label>
        <label>Location<input value={form.location} onChange={event => setForm(current => ({ ...current, location: event.target.value }))}/></label>
      </div>
      <label>Description<textarea required rows={4} value={form.description} onChange={event => setForm(current => ({ ...current, description: event.target.value }))}/></label>
      <div className="application-buttons"><button className="button button-dark" disabled={saving || !ready}><Check size={15}/>{saving ? 'Saving…' : activityId !== null ? 'Save changes' : 'Publish activity'}</button>{activityId !== null && <button type="button" className="button button-outline" disabled={saving} onClick={resetForm}>Cancel edit</button>}</div>
    </form>
    {!ready ? <div className="admin-empty"><Clock3 size={22}/><p>Loading activities…</p></div> : error ? <div className="admin-empty" role="alert"><h2>Could not load activities</h2><p>{error}</p><button type="button" className="text-link" onClick={() => void refreshActivities()}>Try again</button></div> : activities.length ? <><div className="admin-activity-list">{visibleActivities.map(activity => <article className="admin-activity-item" key={activity.id}>{activity.images[0] ? <img src={activity.images[0].imageUrl} alt=""/> : <div className="admin-activity-image-empty"/>}<div><h2>{activity.title}</h2><p>{activity.category} · {activity.images.length} image{activity.images.length === 1 ? '' : 's'}</p></div><button className="text-link" type="button" onClick={() => selectActivity(activity)}>Edit</button><button className="text-link admin-delete" type="button" disabled={saving} onClick={() => void removeActivity(activity.id)}>Delete</button></article>)}</div><nav className="admin-list-pagination" aria-label="Activity pages"><span>Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, activities.length)} of {activities.length}</span><div><button type="button" disabled={currentPage === 1} onClick={() => setCurrentPage(page => Math.max(1, page - 1))}><ChevronLeft size={15}/>Previous</button><span>Page {currentPage} of {pageCount}</span><button type="button" disabled={currentPage === pageCount} onClick={() => setCurrentPage(page => Math.min(pageCount, page + 1))}>Next<ChevronRight size={15}/></button></div></nav></> : <div className="admin-empty"><p>No activities have been published yet.</p></div>}
  </section>
}
