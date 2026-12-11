const stages = ["PR Created", "Sent", "Under review", "Completed"];
const kinds = ["Follow-up", "PO / invoice", "Maintenance / MOM", "Letter / approval", "SAP process note"];
const clean = value => typeof value === "string" ? value.trim() : "";

export function workspaceRoutes(app, db, mapRecord) {
  app.post("/workflow/:id", async (req, res) => {
    const { stage, previous, previousStatus } = req.body;
    const destination = clean(req.body.destination);
    const completed = /^(completed|closed)$/i.test(previousStatus || "");
    const index = stages.indexOf(previous || "PR Created");
    if (completed || index < 0 || stage !== stages[index + 1] || (!destination && stage !== "Completed")) {
      return res.status(400).json({ message: "Choose the next stage and enter the receiving section." });
    }
    const changes = { pr_status: stage, status: stage === "Completed" ? "Completed" : "In Progress",
      pending_with: stage === "Completed" ? null : destination, last_updated_by: req.user.name || req.user.email,
      last_updated_at: new Date().toISOString() };
    if (stage === "Sent") changes.send_to = destination;
    let query = db.from("records").update(changes).eq("id",req.params.id).or("is_deleted.is.null,is_deleted.eq.false");
    for (const [key,value] of [["pr_status",previous],["status",previousStatus]]) {
      query = value == null ? query.is(key,null) : query.eq(key,value);
    }
    const {data,error} = await query.select("*").maybeSingle();
    if (error) return res.status(500).json({message:"Could not update workflow."});
    if (!data) return res.status(409).json({message:"This indent changed. Refresh and open it again."});
    res.json(mapRecord(data));
  });
  app.get("/workflow/:id/history", async (req,res) => {
    const {data,error} = await db.from("tmcam_transitions").select("stage,destination,actor,changed_at")
      .eq("record_id",req.params.id).order("id",{ascending:false});
    error ? res.status(500).json({message:"History unavailable."}) : res.json(data);
  });
  app.get("/work-actions", async (req,res) => {
    const rows = [];
    for (let start=0;;start+=500) {
      const {data,error} = await db.from("tmcam_actions").select("*").order("created_at",{ascending:false}).order("id").range(start,start+499);
      if (error) return res.status(500).json({message:"Could not load office actions."});
      rows.push(...data);
      if (data.length < 500) return res.json(rows);
    }
  });
  app.post("/work-actions", async (req,res) => {
    const {id,kind,due_date} = req.body;
    const title = clean(req.body.title);
    if (!title || !kinds.includes(kind) || !/^[a-f0-9-]{36}$/i.test(id || "")) return res.status(400).json({message:"Check the title and action type."});
    const {error} = await db.from("tmcam_actions").upsert({id,kind,title,pr_no:clean(req.body.pr_no),owner_section:clean(req.body.owner_section),
      due_date:due_date || null,notes:clean(req.body.notes)}, {onConflict:"id",ignoreDuplicates:true});
    error ? res.status(400).json({message:"Could not save the action. Check the date."}) : res.json({success:true});
  });
  app.put("/work-actions/:id", async (req,res) => {
    if (typeof req.body.completed !== "boolean") return res.sendStatus(400);
    const {data,error} = await db.from("tmcam_actions").update({completed:req.body.completed,updated_at:new Date().toISOString()}).eq("id",req.params.id).is("record_id",null).select("id").maybeSingle();
    if (error || !data) return res.status(error ? 500 : 404).json({message:"Could not update this action."});
    res.json({success:true});
  });
}
