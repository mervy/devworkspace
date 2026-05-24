import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema({
  name:             { type: String, required: true },
  // Formato: "<categorySlug>-<folderName>", ex: "javascript-my-app"
  slug:             { type: String, required: true, unique: true },
  category:         { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  fullPath:         { type: String, required: true },

  hasGit:           { type: Boolean, default: false },
  hasDocs:          { type: Boolean, default: false },
  folderCreatedAt:  { type: Date },                              // stat.birthtime da pasta
  lastCommitDate:   { type: Date },
  lastCommitMessage:{ type: String, default: '' },
  lastCommitAuthor: { type: String, default: '' },
  branch:           { type: String, default: '' },

  group:            { type: String, default: '' },               // pasta de agrupamento intermediária (ex: "phaser" dentro de "games")
  summary:          { type: String, default: '' },               // extraído da .docs
  docsStatus:       { type: String, enum: ['ativo', 'pausado', 'concluído', 'arquivado'], default: 'ativo' },

  userComment:      { type: String, default: '' },               // editável pelo usuário
  userStatus:       { type: String, enum: ['ativo', 'pausado', 'concluído', 'arquivado'], default: 'ativo' },
  tags:             [{ type: String }],

  lastScannedAt:    { type: Date },
  isActive:         { type: Boolean, default: true },
  order:            { type: Number, default: 0 },
}, { timestamps: true });

projectSchema.index({ category: 1 });

export default mongoose.model('Project', projectSchema);
