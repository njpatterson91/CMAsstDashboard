interface RoomAssignment {
  id: number
  youth_id: number
  dorm: string
  pod: number
  room_number: number
}

interface Youth {
  id: number
  first_name: string
  last_name: string
}

export const generateDormAssignmentsPDF = async (
  assignments: RoomAssignment[],
  youth: Youth[]
) => {
  try {
    // @ts-ignore
    const { default: pdfMake } = await import('pdfmake/build/pdfmake')
    // @ts-ignore
    const pdfFonts = await import('pdfmake/build/vfs_fonts')

    // Register fonts - handle both module export patterns
    // @ts-ignore
    if (pdfFonts.pdfMake?.vfs) {
      // @ts-ignore
      pdfMake.vfs = pdfFonts.pdfMake.vfs
    } else if (pdfFonts.default?.pdfMake?.vfs) {
      // @ts-ignore
      pdfMake.vfs = pdfFonts.default.pdfMake.vfs
    }

    const youthMap = new Map(youth.map((y) => [y.id, `${y.first_name} ${y.last_name}`]))

    const dorms = ['Alpha', 'Bravo', 'Charlie', 'Delta']
    const podsPerDorm: Record<string, number[]> = {
      Alpha: [1, 2, 3, 4],
      Bravo: [1, 2, 3, 4],
      Charlie: [1, 2],
      Delta: [1, 2],
    }

    const docContent: any[] = []

    // Generate a page for each dorm/pod
    for (const dorm of dorms) {
      for (const pod of podsPerDorm[dorm]) {
        // Title
        docContent.push({
          text: `${dorm} Dorm - Pod ${pod}`,
          style: 'header',
          pageBreak: 'after',
        })

        // Create 10x3 grid
        const tableBody: any[][] = []

        // Get assignments for this pod
        const podAssignments = assignments.filter((a) => a.dorm === dorm && a.pod === pod)
        const assignmentMap = new Map(podAssignments.map((a) => [a.room_number, a.youth_id]))

        // Create 3 rows, 10 columns
        let roomNum = 1
        for (let row = 0; row < 3; row++) {
          const rowData: any[] = []
          for (let col = 0; col < 10; col++) {
            if (roomNum <= 12) {
              const youthId = assignmentMap.get(roomNum)
              const youthName = youthId ? youthMap.get(youthId) : 'Empty'
              rowData.push({
                text: `Room ${roomNum}\n${youthName}`,
                style: youthId ? 'occupiedCell' : 'emptyCell',
              })
              roomNum++
            } else {
              rowData.push('')
            }
          }
          tableBody.push(rowData)
        }

        // Add table
        docContent.push({
          table: {
            body: tableBody,
            widths: Array(10).fill('10%'),
          },
          layout: {
            hLineColor: () => '#000000',
            vLineColor: () => '#000000',
            hLineWidth: () => 0.5,
            vLineWidth: () => 0.5,
            paddingLeft: () => 5,
            paddingRight: () => 5,
            paddingTop: () => 8,
            paddingBottom: () => 8,
          },
          style: 'table',
        })

        // Add spacing between pods (except for the last one)
        if (!(dorm === 'Delta' && pod === 2)) {
          docContent.push({ text: '', pageBreak: 'after' })
        }
      }
    }

    // Remove the last page break
    if (docContent.length > 0 && docContent[docContent.length - 1].text === '' && docContent[docContent.length - 1].pageBreak) {
      docContent.pop()
    }

    const docDefinition: any = {
      content: docContent,
      styles: {
        header: {
          fontSize: 16,
          bold: true,
          alignment: 'center',
          margin: [0, 0, 0, 10],
        },
        table: {
          margin: [10, 10, 10, 10],
        },
        occupiedCell: {
          fontSize: 9,
          alignment: 'center',
          color: '#000000',
          fillColor: '#90EE90',
        },
        emptyCell: {
          fontSize: 9,
          alignment: 'center',
          color: '#000000',
          fillColor: '#E8E8E8',
        },
      },
      pageSize: 'A4',
      pageOrientation: 'landscape',
      pageMargins: [20, 20, 20, 20],
    }

    // Generate PDF
    const timestamp = new Date().toISOString().split('T')[0]
    pdfMake.createPdf(docDefinition).download(`dorm_assignments_${timestamp}.pdf`)
  } catch (error) {
    console.error('PDF generation error:', error)
    throw error
  }
}
