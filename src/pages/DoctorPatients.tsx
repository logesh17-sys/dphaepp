<div style={{ padding: '20px 22px' }}>
  <div style={{ marginBottom: 4 }}>
    
    <div
      style={{
        fontSize: 11,
        color: '#637796',
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
        marginBottom: 12,
        fontWeight: 600,
      }}
    >
      Recent Prescriptions ({selectedPrescriptions.length})
    </div>

    {selectedPrescriptions.length === 0 ? (
      <p style={{ color: '#637796', fontSize: 13 }}>
        No prescriptions on record.
      </p>
    ) : (
      <div className="max-h-[300px] overflow-y-auto pr-2 clinical-scrollbar">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {selectedPrescriptions.map((rx) => (
            <div
              key={rx.id}
              style={{
                background: '#162240',
                border: '1px solid #1A2B45',
                borderRadius: 10,
                padding: '12px 14px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: 6,
                }}
              >
                <span
                  style={{
                    fontWeight: 600,
                    fontSize: 13,
                    color: '#E8F0FE',
                  }}
                >
                  {rx.diagnosis}
                </span>

                <span
                  style={{
                    background: 'rgba(6,200,224,0.1)',
                    border: '1px solid rgba(6,200,224,0.2)',
                    borderRadius: 6,
                    padding: '2px 8px',
                    fontSize: 10,
                    color: '#06C8E0',
                    flexShrink: 0,
                    marginLeft: 8,
                  }}
                >
                  Rx {rx.id.split('-').pop()?.toUpperCase() || rx.id}
                </span>
              </div>

              <div style={{ fontSize: 12, color: '#637796', marginBottom: 4 }}>
                {rx.medicines.map((m) => `${m.name} ${m.dosage}`).join(' · ')}
              </div>

              <div style={{ fontSize: 11, color: '#637796' }}>
                {new Date(rx.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
                {' · '}
                {rx.doctorName}
              </div>
            </div>
          ))}
        </div>
      </div>
    )}

  </div>
</div>
